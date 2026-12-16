
final class PocketReturnTests: XCTestCase {
    func testRoundTripOfFourBundledGames() throws {
        let cards = try Assets.cards()
        var count = 0
        for card in cards {
            for world in Recipe.worlds {
                for feel in Recipe.moves.keys {
                    for target in Recipe.lengths {
                        var edit = card.recipe
                        edit.world = world
                        edit.feel = feel
                        edit.target = target
                        let html = try edit.standalone()
                        let read = try Recipe.latestSettings(in: Data(html.utf8), for: card.recipe)
                        XCTAssertEqual(read, edit)
                        XCTAssertEqual(try Recipe.read(read.encoded()), edit)
                        count += 1
                    }
                }
            }
        }
        XCTAssertEqual(count, 144)
    }

    func testCannotAdoptOtherRulesOrAnotherGame() throws {
        let card = try XCTUnwrap(Assets.cards().first(where: { $0.id == 89 }))
        var edit = card.recipe
        edit.target = 3
        let html = try edit.standalone()
        let raw = try edit.json()
        let rejects = [raw.replacingOccurrences(of: "\"pulse\"", with: "\"switch\""),
                       raw.replacingOccurrences(of: "\"normal\"", with: "\"hard\""),
                       raw.replacingOccurrences(of: "408", with: "47"),
                       raw.replacingOccurrences(of: "\"target\":3", with: "\"target\":6"),
                       raw.replacingOccurrences(of: "{", with: "{\"challenge\":\"decision\","),
                       raw.replacingOccurrences(of: "{", with: "{\"target\":5,"),
                       raw.replacingOccurrences(of: "{", with: "{\"url\":\"file\","),
                       String(repeating: " ", count: 4097) + raw]
        for other in rejects {
            let bytes = Data(html.replacingOccurrences(of: raw, with: other).utf8)
            XCTAssertThrowsError(try Recipe.latestSettings(in: bytes, for: card.recipe))
        }
        XCTAssertThrowsError(try Recipe.latestSettings(in: Data((html + html).utf8), for: card.recipe))
        XCTAssertThrowsError(try Recipe.latestSettings(in: Data(html.utf8), for: .original))
        XCTAssertThrowsError(try Recipe.latestSettings(in: Data("missing".utf8), for: card.recipe))
        XCTAssertThrowsError(try Recipe.latestSettings(in: Data(count: 4_194_305), for: card.recipe))
        let file = try ShareFile.write(Data(html.utf8), name: "latest.html")
        defer { try? FileManager.default.removeItem(at: file.url) }
        let adopted = try Recipe.latestDownload(file, for: card.recipe)
        XCTAssertEqual(adopted.target, 3)
        XCTAssertEqual(card.recipe.target, 5)
        var next = adopted
        next.target = 7
        XCTAssertEqual(try Recipe.latestSettings(in: Data(try next.standalone().utf8), for: adopted).target, 7)
        XCTAssertEqual(adopted.target, 3)
    }
}
