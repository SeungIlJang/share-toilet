import XCTest

final class ToiletStoreUITests: XCTestCase {
    private var app: XCUIApplication!

    override func setUpWithError() throws {
        continueAfterFailure = false
        app = XCUIApplication(bundleIdentifier: "com.sharetoilet.app")
        app.launch()
        XCTAssertTrue(app.webViews.textFields.firstMatch.waitForExistence(timeout: 30))
    }

    private func search(_ text: String) {
        let field = app.webViews.textFields.firstMatch
        let enabled = XCTNSPredicateExpectation(predicate: NSPredicate(format: "enabled == true"), object: field)
        XCTAssertEqual(XCTWaiter.wait(for: [enabled], timeout: 30), .completed, "Search should become available after data loading")
        field.tap()
        field.typeText(text)
        let hideKeyboard = app.keyboards.buttons.matching(NSPredicate(format: "label == %@ OR label == %@", "키보드 가리기", "Hide keyboard")).firstMatch
        if hideKeyboard.exists { hideKeyboard.tap() }
        app.webViews.firstMatch.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.2)).tap()
    }

    func testRegionalSearchAndPanel() {
        search("강남구")
        let result = app.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "강남구")).firstMatch
        XCTAssertTrue(result.waitForExistence(timeout: 15), "Regional search should show matching facility data")
        let expand = app.buttons["목록 펼치기"]
        XCTAssertTrue(expand.exists)
        expand.tap()
        XCTAssertTrue(app.buttons["목록 접기"].exists)
        app.buttons["목록 접기"].tap()
        XCTAssertTrue(app.buttons["목록 펼치기"].exists)
        XCTAssertFalse(app.buttons["광고 로그"].exists, "The iOS build has no advertising SDK")
        XCTAssertTrue(app.links["고객지원"].exists)
    }

    func testMapSelectionAndRouteControls() {
        search("서울시청")
        let place = app.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "서울시청 본관 B1층 시민청 출입구")).firstMatch
        XCTAssertTrue(place.waitForExistence(timeout: 15))
        place.tap()
        let route = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "경로추가")).firstMatch
        XCTAssertTrue(route.waitForExistence(timeout: 20), "A rendered map must open the selected facility's information card")
        XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "사용가능")).firstMatch.exists)
        let headingVisible = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
            self.app.webViews.staticTexts.matching(NSPredicate(format: "label == %@", "서울시청 본관 B1층 시민청 출입구")).allElementsBoundByIndex.contains {
                $0.frame.minY >= self.app.frame.minY + 24 && $0.frame.maxY < route.frame.minY
            }
        }, object: nil)
        XCTAssertEqual(XCTWaiter.wait(for: [headingVisible], timeout: 10), .completed, "Facility heading must remain visible above its route controls")
        let selectionShot = XCTAttachment(screenshot: app.screenshot())
        selectionShot.name = "toilet-facility-details"
        selectionShot.lifetime = .keepAlways
        add(selectionShot)
        route.tap()
        XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "경로보기")).firstMatch.waitForExistence(timeout: 10))
        let routeShot = XCTAttachment(screenshot: app.screenshot())
        routeShot.name = "toilet-route-stop"
        routeShot.lifetime = .keepAlways
        add(routeShot)
    }
}
