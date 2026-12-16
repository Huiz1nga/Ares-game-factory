import SwiftUI
import Combine
import MetalKit
import JavaScriptCore
import QuartzCore

enum Entry: String, Hashable {
    case play, handoff, replay
}

struct Snapshot: Decodable {
    let tick: Int
    let score: Int
    let target: Int
    let status: String
    let hint: String
    let fuel: Int
    let blocked: Bool
    let loop: Int
    var values: [Float]
}

final class TrailCore {
    private let context: JSContext
    private let startFunction: JSValue
    private let frameFunction: JSValue
    init() throws {
        guard let js = JSContext() else { throw PocketIssue.rendering("本机无法初始化规则引擎。") }
        context = js
        // Only bundled, reviewed code runs in this context. No native objects, network, or user source.
        js.evaluateScript(try Assets.string("Trail.js"))
        guard js.exception == nil,
              let api = js.objectForKeyedSubscript("PocketTrail"), !api.isUndefined,
              let start = api.objectForKeyedSubscript("startJSON"), !start.isUndefined,
              let step = api.objectForKeyedSubscript("frameJSON"), !step.isUndefined
            else { throw PocketIssue.rendering("规则文件载入失败。") }
        startFunction = start
        frameFunction = step
    }
    func start(_ r: Recipe, _ mode: Entry) throws -> Snapshot {
        guard r.isAllowed, r.number == 90, mode == .play || r == Recipe.original
            else { throw PocketIssue.invalid }
        return try read(startFunction.call(withArguments: [try r.json(), mode.rawValue]))
    }
    func step(_ count: Int, _ mask: Int) throws -> Snapshot {
        try read(frameFunction.call(withArguments: [count, mask]))
    }
    private func read(_ value: JSValue?) throws -> Snapshot {
        guard context.exception == nil, let text = value?.toString()
            else { throw PocketIssue.rendering("规则引擎输出无效。") }
        let s = try JSONDecoder().decode(Snapshot.self, from: Data(text.utf8))
        guard s.values.count == 36 && s.values.allSatisfy({ $0.isFinite })
            else { throw PocketIssue.rendering("画面参数不完整。") }
        return s
    }
}

struct DrawLog {
    private(set) var intervals: [Double] = []
    private(set) var seconds = 0.0
    private(set) var discardMS = 0.0
    private(set) var worstThermal = 0
    private(set) var missed = 0
    var from = [0, 0]
    var thermalStart = ProcessInfo.processInfo.thermalState.rawValue
    mutating func record(_ sec: Double) {
        if sec <= 0 { return }
        intervals.append(sec * 1000)
        seconds += sec
        discardMS += max(0, sec * 1000 - 200)
        if intervals.count % 60 == 1 {
            worstThermal = max(worstThermal, ProcessInfo.processInfo.thermalState.rawValue)
        }
    }
    mutating func unavailable() { missed += 1 }
    func report(width: Int, recipe: Recipe, entry: Entry, frame: Snapshot) throws -> Data {
        let sorted = intervals.sorted()
        func percentile(_ fraction: Double) -> Any {
            guard !sorted.isEmpty else { return NSNull() }
            return sorted[Int(ceil(fraction * Double(sorted.count))) - 1]
        }
        #if targetEnvironment(simulator)
        let system = "simulator"
        #else
        let system = "device"
        #endif
        let data: [String:Any] = [
            "format":"zaochang.interval.v1",
            "pairID":try Assets.string("PairID.txt").trimmingCharacters(in:.whitespacesAndNewlines),
            "platform":"iOS", "execution":system, "scene":"clip-90",
            "recipe":try JSONSerialization.jsonObject(with: recipe.encoded()),
            "path":"metal", "mode":entry.rawValue, "pixels":[width,width*9/16],
            "stepHz":60, "callbackLimitHz":60, "first":from, "last":[frame.loop,frame.tick],
            "event":"MTKView.draw", "sampleCount":intervals.count, "activeSeconds":seconds,
            "meanCallbackHz":seconds > 0 ? Double(intervals.count) / seconds : 0.0,
            "p50":percentile(0.5), "p95":percentile(0.95), "p99":percentile(0.99),
            "over33ms":intervals.filter{$0 > 33.33}.count, "over50ms":intervals.filter{$0 > 50}.count,
            "simulationDiscardMs":discardMS, "missingDrawable":missed, "complete15min":seconds >= 900,
            "thermalStateInitial":thermalStart, "thermalStatePeak":max(thermalStart,worstThermal),
            "thermalStateAtExport":ProcessInfo.processInfo.thermalState.rawValue,
            "humanEvidence":false, "performanceVerdict":NSNull()
        ]
        return try JSONSerialization.data(withJSONObject: data, options: [.prettyPrinted,.sortedKeys])
    }
}

final class TrailDriver: NSObject, ObservableObject, MTKViewDelegate {
    @Published private(set) var snapshot: Snapshot?
    @Published private(set) var running = false
    @Published private(set) var failure: String?
    @Published private(set) var width = 1440
    @Published private(set) var mode: Entry
    @Published private(set) var note = "等待开始"
    let recipe: Recipe
    private var latest: Snapshot?
    private var engine: TrailCore?
    private var queue: MTLCommandQueue?
    private var pipeline: MTLRenderPipelineState?
    private weak var view: MTKView?
    private var direction = 0
    private var dash = false
    private var prev: CFTimeInterval?
    private var debt = 0.0
    private var log = DrawLog()
    private var backgroundBreak = false

    init(recipe: Recipe, entry: Entry) {
        self.recipe = recipe
        self.mode = entry
        super.init()
        do {
            engine = try TrailCore()
            try load(entry)
        } catch { failure = error.localizedDescription }
    }
    private func load(_ entry: Entry) throws {
        guard let core = engine else { throw PocketIssue.rendering("规则未启动。") }
        let initial = try core.start(recipe, entry)
        latest = initial
        snapshot = initial
        mode = entry
        direction = 0; dash = false; debt = 0
        clearLog()
        view?.setNeedsDisplay()
    }
    func mount(_ surface: MTKView) {
        do {
            guard let device = surface.device, let queue = device.makeCommandQueue(),
                  let lib = device.makeDefaultLibrary(), let v = lib.makeFunction(name: "summitVertex"),
                  let f = lib.makeFunction(name: "summitFragment")
                else { throw PocketIssue.rendering("此环境无法载入 Metal，请用网页对照版。") }
            let desc = MTLRenderPipelineDescriptor()
            desc.vertexFunction = v; desc.fragmentFunction = f
            desc.colorAttachments[0].pixelFormat = .bgra8Unorm
            self.queue = queue
            self.pipeline = try device.makeRenderPipelineState(descriptor: desc)
            surface.colorPixelFormat = .bgra8Unorm
            surface.clearColor = MTLClearColorMake(0.08,0.16,0.2,1)
            surface.autoResizeDrawable = false
            surface.preferredFramesPerSecond = 60
            surface.framebufferOnly = true
            surface.enableSetNeedsDisplay = true
            surface.isPaused = true
            surface.delegate = self
            view = surface
            setSize(width)
            if running { sync() }
        } catch {
            DispatchQueue.main.async { [weak self] in self?.failure = error.localizedDescription }
        }
    }
    private func setSize(_ w: Int) {
        view?.drawableSize = CGSize(width: CGFloat(w), height: CGFloat(w*9/16))
        view?.setNeedsDisplay()
    }
    func resize(_ w: Int) {
        guard [960,1440,1920].contains(w), w != width else { return }
        width = w
        clearLog()
        setSize(w)
    }
    func clearLog() {
        prev = nil; log = DrawLog()
        log.from = [latest?.loop ?? 0, latest?.tick ?? 0]
        backgroundBreak = false
        note = "本段从第 \(latest?.tick ?? 0) 步开始"
    }
    func newGame(_ entry: Entry, autoplay: Bool = false) {
        pause()
        do {
            try load(entry)
            if autoplay { resume() }
        } catch { failure = error.localizedDescription }
    }
    func steer(_ mask: Int) {
        guard mode != .replay else { return }
        direction = mask & 15
        if direction != 0 && !running { resume() }
    }
    func burst(_ held: Bool) { dash = mode != .replay && held }
    func pause(background: Bool = false) {
        running = false; prev = nil; direction = 0; dash = false
        if background { backgroundBreak = true }
        snapshot = latest
        sync()
    }
    func resume() {
        guard failure == nil, latest?.status == "playing" else { return }
        if backgroundBreak || !log.intervals.isEmpty { clearLog() }
        running = true; prev = nil; sync()
    }
    private func sync() {
        view?.enableSetNeedsDisplay = !running
        view?.isPaused = !running
        if !running { view?.setNeedsDisplay() }
    }
    func export() throws -> ShareFile {
        pause()
        guard let frame = latest else { throw PocketIssue.invalid }
        let bytes = try log.report(width: width, recipe: recipe, entry: mode, frame: frame)
        return try ShareFile.write(bytes, name: "zaochang-frames-metal.json")
    }
    func mtkView(_ view: MTKView, drawableSizeWillChange size: CGSize) {}
    func draw(in view: MTKView) {
        guard let core = engine, let queue = queue, let pipeline = pipeline else { return }
        if running {
            let now = CACurrentMediaTime()
            let delta = max(0, now - (prev ?? now))
            prev = now
            log.record(delta)
            debt += min(0.2, delta) * 60
            let ticks = min(12, Int(floor(debt+0.00000001)))
            debt -= Double(ticks)
            do {
                let result = try core.step(ticks, direction | (dash ? 16 : 0))
                latest = result
                if result.hint != snapshot?.hint || result.score != snapshot?.score ||
                    result.status != snapshot?.status || log.intervals.count % 8 == 0 { snapshot = result }
                if log.intervals.count % 60 == 0 {
                    note = "\(Int(log.seconds)) 秒 · \(log.intervals.count) 次回调 · 第 \(result.tick) 步"
                }
                if result.status != "playing" || log.intervals.count >= 120000 {
                    pause()
                    if log.intervals.count >= 120000 { note = "记录已满，请导出后重新计时。" }
                }
            } catch { failure = error.localizedDescription; pause(); return }
        }
        guard let frame = latest, let pass = view.currentRenderPassDescriptor,
              let drawable = view.currentDrawable, let cmd = queue.makeCommandBuffer(),
              let enc = cmd.makeRenderCommandEncoder(descriptor: pass) else {
            if running { log.unavailable() }; return
        }
        var values = frame.values
        values[24] = Float(drawable.texture.width); values[25] = Float(drawable.texture.height)
        enc.setRenderPipelineState(pipeline)
        values.withUnsafeBufferPointer { buf in
            if let start = buf.baseAddress {
                enc.setFragmentBytes(start, length: buf.count * MemoryLayout<Float>.stride, index: 0)
            }
        }
        enc.drawPrimitives(type: .triangle, vertexStart: 0, vertexCount: 3)
        enc.endEncoding()
        cmd.present(drawable)
        cmd.commit()
    }
}

struct SummitCanvas: UIViewRepresentable {
    let driver: TrailDriver
    func makeUIView(context: Context) -> MTKView {
        let view = MTKView(frame: .zero, device: MTLCreateSystemDefaultDevice())
        driver.mount(view)
        return view
    }
    func updateUIView(_ view: MTKView, context: Context) {}
    static func dismantleUIView(_ view: MTKView, coordinator: ()) {
        view.isPaused = true
        view.delegate = nil
    }
}
