
// Called only with the just-finished, app-owned download. No external HTML is
// executed or installed. The native game is regenerated from bundled media.
enum PocketReturnIssue: LocalizedError {
    case differentGame, webOnly, unreadable
    var errorDescription: String? {
        switch self {
        case .differentGame:
            return "这份设置和当前作品不一致。创作页保留原有版本。"
        case .webOnly:
            return "玩法、难度或额外效果超出了手机编辑器支持的范围。请保留完整网页，原稿不变。"
        case .unreadable:
            return "没有读到完整设置。请回到试玩页再下载一次。"
        }
    }
}

extension Recipe {
    private static let returnByteLimit = 4_194_304

    static func latestSettings(in data: Data, for draft: Recipe) throws -> Recipe {
        guard draft.isAllowed, !data.isEmpty, data.count <= returnByteLimit,
              let html = String(data: data, encoding: .utf8) else { throw PocketReturnIssue.unreadable }
        let tag = "<script type=\"application/json\" id=\"zc-config\">"
        guard let head = html.range(of: tag),
              let tail = html.range(of: "</script>", range: head.upperBound..<html.endIndex),
              html.range(of: tag, range: head.upperBound..<html.endIndex) == nil
            else { throw PocketReturnIssue.unreadable }
        let block = html[head.upperBound..<tail.lowerBound]
        guard block.utf8.count <= 4096, !block.contains("<"), !block.contains("\\"),
              let raw = try? JSONSerialization.jsonObject(with: Data(block.utf8)) as? [String: Any]
            else { throw PocketReturnIssue.unreadable }
        guard raw["engine"] as? String == draft.engine, raw["seed"] as? Int == draft.seed
            else { throw PocketReturnIssue.differentGame }
        guard raw["pattern"] as? String == draft.pattern, raw["difficulty"] as? String == draft.difficulty,
              Set(raw.keys) == Set(["engine","seed","pattern","difficulty","world","feel","target"])
            else { throw PocketReturnIssue.webOnly }
        // The four built-in exporters only write flat, unescaped enum values and integers.
        guard block.filter({ $0 == ":" }).count == 7,
              let value = try? Self.read(Data(block.utf8)), value.number == draft.number
            else { throw PocketReturnIssue.unreadable }
        return value
    }

    static func latestDownload(_ file: ShareFile, for draft: Recipe) throws -> Recipe {
        let url = file.url
        guard url.isFileURL, url.pathExtension.lowercased() == "html",
              let handle = try? FileHandle(forReadingFrom: url) else { throw PocketReturnIssue.unreadable }
        defer { try? handle.close() }
        guard let bytes = try handle.read(upToCount: returnByteLimit + 1) else { throw PocketReturnIssue.unreadable }
        return try latestSettings(in: bytes, for: draft)
    }
}
