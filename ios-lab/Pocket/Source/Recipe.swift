import Foundation
import Combine
import SwiftUI
import UniformTypeIdentifiers

enum PocketIssue: LocalizedError {
    case missing(String), invalid, tooLarge, rendering(String)
    var errorDescription: String? {
        switch self {
        case .missing(let name): return "找不到随附文件 " + name
        case .invalid: return "这不是受支持的造场配方。请选择本应用导出的配置文件。"
        case .tooLarge: return "配方超过 4 KB，已停止导入。"
        case .rendering(let message): return message
        }
    }
}

enum Assets {
    static func url(_ filename: String) throws -> URL {
        guard let url = Bundle.main.url(forResource: filename, withExtension: nil, subdirectory: "Media")
            else { throw PocketIssue.missing(filename) }
        return url
    }
    static func string(_ name: String) throws -> String {
        try String(contentsOf: url(name), encoding: .utf8)
    }
    static func cards() throws -> [GameCard] {
        let all = try JSONDecoder().decode([GameCard].self, from: Data(contentsOf: url("Catalog.json")))
        guard all.map(\.id) == [90, 89, 41, 91], all.allSatisfy({ $0.recipe.isAllowed && $0.recipe.number == $0.id })
            else { throw PocketIssue.invalid }
        return all
    }
}

struct Recipe: Codable, Hashable, Identifiable {
    let engine: String
    var world: String
    var feel: String
    let pattern: String
    let difficulty: String
    let seed: Int
    var target: Int

    static let original = Recipe(engine: "traverse", world: "alpine", feel: "flow",
                                 pattern: "sweep", difficulty: "normal", seed: 171, target: 5)
    static let worlds = ["alpine", "ink", "dusk", "neon"]
    static let looks = ["alpine":"雪岭", "ink":"水墨", "dusk":"落日", "neon":"霓虹"]
    static let moves = ["flow":"平顺", "weight":"惯性", "snap":"灵敏"]
    static let lengths = [3, 5, 7]
    var number: Int {
        switch (engine, seed, pattern, difficulty) {
        case ("traverse", 171, "sweep", "normal"): return 90
        case ("workshop", 408, "pulse", "normal"): return 89
        case ("settle", 42, "sweep", "normal"): return 41
        case ("survive", 103, "sweep", "hard"): return 91
        default: return -1
        }
    }
    var title: String {
        [90:"雪峰巡灯", 89:"果汁作坊", 41:"水墨小城", 91:"夜城追光"][number] ?? "未知作品"
    }
    var unit: String { [90:"盏", 89:"单", 41:"人", 91:"枚"][number] ?? "分" }
    var caption: String {
        [Self.looks[world] ?? "", Self.moves[feel] ?? "", "\(target) " + unit].joined(separator: " · ")
    }
    var id: String { "clip-\(number)-\(world)-\(feel)-\(target)" }
    var isAllowed: Bool {
        number > 0 && Self.worlds.contains(world) && Self.moves[feel] != nil && Self.lengths.contains(target)
    }
    static func read(_ data: Data) throws -> Recipe {
        guard data.count <= 4096 else { throw PocketIssue.tooLarge }
        guard let raw = try JSONSerialization.jsonObject(with: data) as? [String:Any],
              Set(raw.keys) == Set(["engine","world","feel","pattern","difficulty","seed","target"])
            else { throw PocketIssue.invalid }
        let r = try JSONDecoder().decode(Recipe.self, from: data)
        guard r.isAllowed else { throw PocketIssue.invalid }
        return r
    }
    static func imported(_ url: URL) throws -> Recipe {
        guard url.isFileURL, url.pathExtension.lowercased() == "json" else { throw PocketIssue.invalid }
        let allowed = url.startAccessingSecurityScopedResource()
        defer { if allowed { url.stopAccessingSecurityScopedResource() } }
        let file = try FileHandle(forReadingFrom: url)
        defer { try? file.close() }
        let data = try file.read(upToCount: 4097) ?? Data()
        return try read(data)
    }
    func encoded() throws -> Data {
        guard isAllowed else { throw PocketIssue.invalid }
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.sortedKeys]
        return try encoder.encode(self)
    }
    func json() throws -> String { String(decoding: try encoded(), as: UTF8.self) }
    func standalone() throws -> String {
        guard isAllowed else { throw PocketIssue.invalid }
        var html = try Assets.string("clip-\(number).html")
        let opener = "<script type=\"application/json\" id=\"zc-config\">"
        guard let start = html.range(of: opener)?.upperBound,
              let end = html.range(of: "</script>", range: start..<html.endIndex)?.lowerBound
            else { throw PocketIssue.invalid }
        let base = try Self.read(Data(html[start..<end].utf8))
        guard base.number == number else { throw PocketIssue.invalid }
        // Only enumerated recipe values can enter this inert JSON element.
        html.replaceSubrange(start..<end, with: try json())
        return html
    }
}

struct GameCard: Decodable, Identifiable {
    let id: Int
    let name: String
    let config: Recipe
    var recipe: Recipe { config }
    var lead: String {
        switch id {
        case 90: return "走过头了。回到灯下，松手站稳。"
        case 89: return "苹果装满一筐，先榨汁还是升级？"
        case 41: return "给小岛添一处新家，迎接第一位住客。"
        default: return "贴着边缘绕过去，抢到第二枚能量。"
        }
    }
}

struct ShareFile: Identifiable {
    let id = UUID()
    let url: URL
    static func write(_ bytes: Data, name: String) throws -> ShareFile {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let url = dir.appendingPathComponent(name)
        try bytes.write(to: url, options: .atomic)
        return ShareFile(url: url)
    }
}

final class Shelf: ObservableObject {
    @Published var items: [Recipe] = []
    private let key = "pocket.local.shelf.v1"
    init() {
        if let data = UserDefaults.standard.data(forKey: key),
           let prior = try? JSONDecoder().decode([Recipe].self, from: data) {
            items = Array(prior.filter(\.isAllowed).prefix(144))
        }
    }
    func keep(_ r: Recipe) {
        guard r.isAllowed else { return }
        items.removeAll { $0.id == r.id }
        items.insert(r, at: 0)
        if let data = try? JSONEncoder().encode(items) {
            UserDefaults.standard.set(data, forKey: key)
        }
    }
}
