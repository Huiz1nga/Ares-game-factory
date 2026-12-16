import XCTest
import MetalKit
@testable import ZaochangPocket

final class PocketTests: XCTestCase {
    func testRealMediaAndShareBoundary() throws {
        let all = try Assets.cards()
        XCTAssertEqual(all.count,4)
        for card in all {
            for ext in ["mp4","jpg","html"] {
                XCTAssertTrue(FileManager.default.fileExists(atPath: try Assets.url("clip-\(card.id)." + ext).path))
            }
            for world in Recipe.worlds {
                for feel in Recipe.moves.keys {
                    for target in Recipe.lengths {
                        var recipe = card.recipe
                        recipe.feel = feel; recipe.world = world; recipe.target = target
                        XCTAssertEqual(try Recipe.read(recipe.encoded()),recipe)
                        let page = try recipe.standalone()
                        XCTAssertTrue(page.contains(try recipe.json()))
                        XCTAssertTrue(page.contains("connect-src 'none'"))
                    }
                }
            }
        }
    }
    func testRecipeRefusesRequestsOutsideCatalog() throws {
        let good = try Recipe.original.json()
        for raw in [good.replacingOccurrences(of:"alpine",with:"https://example.invalid"),
                    good.replacingOccurrences(of:"171",with:"172"),
                    good.replacingOccurrences(of:"\"target\":5",with:"\"target\":17"),
                    good.replacingOccurrences(of:"{",with:"{\"script\":\"test\","),
                    "[]",String(repeating:" ",count:4097)] {
            XCTAssertThrowsError(try Recipe.read(Data(raw.utf8)))
        }
        var changed = Recipe.original
        changed.feel = "weight"
        let core = try TrailCore()
        XCTAssertThrowsError(try core.start(changed,.handoff))
        XCTAssertThrowsError(try core.start(changed,.replay))
        XCTAssertEqual(try core.start(changed,.play).tick,0)
    }
    func testHighPointAndRelease() throws {
        let game = try TrailCore()
        var at = try game.start(.original,.handoff)
        XCTAssertEqual(at.tick,360)
        XCTAssertEqual(at.fuel,45)
        XCTAssertEqual(at.values.count,36)
        XCTAssertEqual(at.values[1],19.315005,accuracy:0.0001)
        for _ in 0..<53 { at = try game.step(1,8) }
        XCTAssertEqual(at.score,0)
        for _ in 0..<21 { at = try game.step(1,0) }
        XCTAssertEqual(at.score,1)
        _ = try game.start(.original,.handoff)
        for _ in 0..<120 { at = try game.step(1,0) }
        XCTAssertEqual(at.score,0)
    }
    func testLoopMatchesOriginalCapture() throws {
        let game = try TrailCore()
        var at = try game.start(.original,.replay)
        for _ in 0..<71 { at = try game.step(8,0) }
        XCTAssertEqual(at.tick,568)
        XCTAssertEqual(at.score,1)
        XCTAssertEqual(at.fuel,46)
        XCTAssertEqual(at.values[1],16.567589,accuracy:0.0001)
        at = try game.step(1,0)
        XCTAssertEqual(at.tick,1)
        XCTAssertEqual(at.loop,1)
    }
    func testMetalFunctionsAndGeometry() throws {
        guard let device = MTLCreateSystemDefaultDevice() else { throw XCTSkip("无 Metal 设备") }
        let lib = try XCTUnwrap(device.makeDefaultLibrary())
        let d = MTLRenderPipelineDescriptor()
        d.vertexFunction = try XCTUnwrap(lib.makeFunction(name:"summitVertex"))
        d.fragmentFunction = try XCTUnwrap(lib.makeFunction(name:"summitFragment"))
        d.colorAttachments[0].pixelFormat = .bgra8Unorm
        let pipeline = try device.makeRenderPipelineState(descriptor:d)
        let desc = MTLTextureDescriptor.texture2DDescriptor(pixelFormat:.bgra8Unorm,width:320,height:180,mipmapped:false)
        desc.storageMode = .shared
        desc.usage = [.renderTarget]
        let texture = try XCTUnwrap(device.makeTexture(descriptor:desc))
        let pass = MTLRenderPassDescriptor()
        pass.colorAttachments[0].texture = texture
        pass.colorAttachments[0].loadAction = .clear
        pass.colorAttachments[0].storeAction = .store
        let queue = try XCTUnwrap(device.makeCommandQueue())
        let buffer = try XCTUnwrap(queue.makeCommandBuffer())
        let enc = try XCTUnwrap(buffer.makeRenderCommandEncoder(descriptor:pass))
        var v = try TrailCore().start(.original,.handoff).values
        v[24] = 320; v[25] = 180
        enc.setRenderPipelineState(pipeline)
        v.withUnsafeBufferPointer { ptr in
            if let start = ptr.baseAddress { enc.setFragmentBytes(start,length:ptr.count*4,index:0) }
        }
        enc.drawPrimitives(type:.triangle,vertexStart:0,vertexCount:3)
        enc.endEncoding()
        buffer.commit()
        buffer.waitUntilCompleted()
        XCTAssertEqual(buffer.status,.completed)
        var pixels = [UInt8](repeating:0,count:320*180*4)
        pixels.withUnsafeMutableBytes { raw in
            if let dst = raw.baseAddress {
                texture.getBytes(dst,bytesPerRow:320*4,from:MTLRegionMake2D(0,0,320,180),mipmapLevel:0)
            }
        }
        let tones = Set(stride(from:0,to:pixels.count,by:4).map { pixels[$0] })
        XCTAssertGreaterThan(tones.count,40)
    }
}
