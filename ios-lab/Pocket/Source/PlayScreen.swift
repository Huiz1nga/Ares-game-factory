import SwiftUI

struct Stick: View {
    let update: (Int)->Void
    @GestureState private var touch: CGPoint?
    private let diameter: CGFloat = 126
    private func vector(_ point: CGPoint?) -> CGSize {
        guard let point else { return .zero }
        let x = point.x - diameter / 2, y = point.y - diameter / 2
        let scale = max(1, hypot(x,y) / (diameter * 0.30))
        return CGSize(width:x/scale, height:y/scale)
    }
    var body: some View {
        let offset = vector(touch)
        ZStack {
            Circle().fill(Color.slateBlue).overlay(Circle().stroke(.white.opacity(0.2)))
            Image(systemName:"arrow.up").offset(y:-49)
            Image(systemName:"arrow.right").offset(x:49)
            Image(systemName:"arrow.down").offset(y:49)
            Image(systemName:"arrow.left").offset(x:-49)
            Circle().fill(.linearGradient(colors:[.white.opacity(0.58),.cyan.opacity(0.24)],startPoint:.topLeading,endPoint:.bottomTrailing))
                .frame(width:46,height:46).offset(offset)
        }
        .font(.caption.bold()).frame(width:diameter,height:diameter)
        .contentShape(Circle())
        .gesture(DragGesture(minimumDistance:0,coordinateSpace:.local).updating($touch) { event,current,_ in
            current = event.location
        })
        .onChange(of:touch) { _, point in
            let d = vector(point)
            let dead = max(diameter * 0.054, max(abs(d.width),abs(d.height))*0.45)
            let x = d.width < -dead ? 1 : d.width > dead ? 2 : 0
            let y = d.height < -dead ? 4 : d.height > dead ? 8 : 0
            update(x | y)
        }
        .accessibilityElement(children:.ignore)
        .accessibilityLabel("拖动摇杆移动，松手停下")
    }
}

struct Boost: View {
    let action: (Bool)->Void
    @GestureState private var pressed = false
    var body: some View {
        Text("冲刺").font(.headline)
            .foregroundStyle(pressed ? Color.deepSea : Color.lime)
            .frame(width:88,height:88)
            .background(pressed ? Color.lime : Color.slateBlue,in:Circle())
            .overlay(Circle().stroke(Color.lime.opacity(0.55)))
            .contentShape(Circle())
            .gesture(DragGesture(minimumDistance:0).updating($pressed) { _,held,_ in held = true })
            .onChange(of:pressed) { _, value in action(value) }
            .accessibilityLabel("冲刺")
    }
}

struct PlayScreen: View {
    @StateObject private var driver: TrailDriver
    @Environment(\.scenePhase) private var phase
    @State private var share: ShareFile?
    @State private var warning: String?
    @Environment(\.verticalSizeClass) private var verticalSize
    init(recipe: Recipe, entry: Entry) {
        _driver = StateObject(wrappedValue: TrailDriver(recipe:recipe,entry:entry))
    }
    var body: some View {
        GeometryReader { bounds in
            let landscape = verticalSize == .compact
            ScrollView {
                VStack(alignment:.leading,spacing:15) {
                    if !landscape { heading }
                    if let problem = driver.failure {
                        Text(problem).foregroundStyle(.orange)
                    } else {
                        if landscape {
                            ZStack(alignment:.bottom) {
                                canvas
                                if driver.mode != .replay { controls.padding(8).opacity(0.86) }
                            }
                            .frame(maxWidth:min(bounds.size.width - 28,max(260,(bounds.size.height-2)*16/9)))
                            .frame(maxWidth:.infinity)
                        } else { canvas }
                        Text(prompt).font(.headline).frame(minHeight:42,alignment:.leading)
                        actions
                        if !landscape && driver.mode != .replay { controls }
                        Text("靠近金灯，松开方向停稳。绕去蓝泉可补灯油。")
                            .font(.caption).foregroundStyle(.secondary)
                        engineSettings
                    }
                    NavigationLink(value: Route.edit(driver.recipe)) { Text("做我的版本") }
                        .buttonStyle(DeckButton())
                    NavigationLink(value: Route.web(.game(driver.recipe))) { Text("同一份配方，试试网页版") }
                        .buttonStyle(DeckButton())
                    NavigationLink(value: Route.web(.bench)) { Text("打开原版画面实验") }
                        .buttonStyle(DeckButton())
                }.padding(.horizontal,14).padding(.vertical,landscape ? 0 : 12)
                    .frame(maxWidth:880)
            }.frame(maxWidth:.infinity)
        }
        .background(Color.deepSea)
        .navigationTitle("雪峰巡灯").navigationBarTitleDisplayMode(.inline)
        .onDisappear { driver.pause() }
        .onChange(of:phase) { _, next in if next != .active { driver.pause(background:true) } }
        .sheet(item:$share) { ShareSheet(file:$0) }
    }
    var heading: some View {
        HStack {
            Text(driver.recipe.caption).font(.subheadline.bold())
            Spacer()
            Text("METAL · \(driver.width)").font(.caption.monospacedDigit()).foregroundStyle(Color.lime)
        }
    }
    var canvas: some View {
        SummitCanvas(driver:driver)
            .aspectRatio(16.0/9.0,contentMode:.fit)
            .background(Color.slateBlue)
            .clipShape(RoundedRectangle(cornerRadius:16))
            .overlay(alignment:.top) {
                if let s = driver.snapshot {
                    HStack {
                        badge("营灯 \(s.score) / \(s.target)")
                        Spacer()
                        if driver.mode == .replay { badge("回放 · \(s.tick)") }
                        Spacer()
                        badge("灯油 \(s.fuel)")
                    }.padding(10).allowsHitTesting(false)
                }
            }
            .accessibilityLabel("雪峰巡灯实机")
    }
    func badge(_ text: String) -> some View {
        Text(text).font(.caption.bold().monospacedDigit()).padding(.vertical,5).padding(.horizontal,10)
            .background(Color.black.opacity(0.64),in:Capsule())
    }
    var prompt: String {
        if driver.mode == .handoff && driver.snapshot?.tick == 360 {
            return "向下走回金圈，松开方向，停稳点灯。"
        }
        if driver.mode == .replay { return "使用同一段 568 步的操作，循环回放。" }
        return driver.snapshot?.hint ?? "正在准备场景…"
    }
    var controls: some View {
        HStack(spacing:16) {
            Stick(update:driver.steer)
            Spacer(minLength:4)
            Boost(action:driver.burst)
        }.padding(.horizontal,14)
    }
    var actions: some View {
        HStack(spacing:8) {
            if driver.snapshot?.status == "playing" {
                Button(driver.running ? "暂停" : "开始") {
                    if driver.running { driver.pause() } else { driver.resume() }
                }.buttonStyle(DeckButton(prominent:true))
            } else {
                Button("再来一局") { driver.newGame(driver.mode) }.buttonStyle(DeckButton(prominent:true))
            }
            Button("从头玩") { driver.newGame(.play) }.buttonStyle(DeckButton())
            if driver.recipe == Recipe.original {
                Button("回到高光") { driver.newGame(.handoff) }.buttonStyle(DeckButton())
            }
        }
    }
    var engineSettings: some View {
        VStack(alignment:.leading,spacing:12) {
            Divider()
            Text("绘制分辨率").font(.subheadline.bold())
            Picker("绘制分辨率",selection:Binding(get:{driver.width},set:{driver.resize($0)})) {
                ForEach([960,1440,1920],id:\.self) { w in Text("\(w) × \(w*9/16)").tag(w) }
            }.pickerStyle(.segmented)
            if driver.recipe == Recipe.original {
                Button(driver.mode == .replay ? "结束回放" : "同局回放") {
                    if driver.mode == .replay { driver.newGame(.handoff) }
                    else { driver.newGame(.replay,autoplay:true) }
                }.buttonStyle(DeckButton())
            }
            DisclosureGroup("画面实测记录") {
                VStack(alignment:.leading,spacing:12) {
                    Text(driver.note).font(.footnote.monospacedDigit())
                    Text("记录 CPU 收到绘制回调的间隔，实际显示、GPU 耗时和电量另用真机工具核对。")
                        .font(.footnote).foregroundStyle(.secondary)
                    HStack {
                        Button("重新计时") { driver.clearLog() }
                        Button("导出记录") {
                            do { share = try driver.export() } catch { warning = error.localizedDescription }
                        }
                    }.buttonStyle(DeckButton())
                    if let warning { Text(warning).font(.callout).foregroundStyle(.orange) }
                }.padding(.vertical,8)
            }
        }
    }
}
