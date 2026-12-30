// Lo que el recorrido hace en las pantallas del iPhone, por fuera de Fortka.
import XCTest

extension Recorrido {
  /// Agrega un widget como lo haría una persona. `page`: en cuál página de la lista está; con `seeUntil`, antes mira y
  /// fotografía todas hasta esa.
  @MainActor func addWidget(_ name: String, page: Int, seeUntil last: Int = 0) {
    let empty = springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.72))
    empty.press(forDuration: 2.5)
    sleep(2)
    guard press(["Editar", "Edit"], name) else { return look("widget-1-\(name)") }
    guard press(["Agregar widget", "Añadir widget", "Add Widget"], name) else { return look("widget-2-\(name)") }
    sleep(3)
    let search = springboard.searchFields.firstMatch
    guard search.waitForExistence(timeout: 5) else { return look("widget-3-\(name)") }
    search.tap()
    search.typeText("Fortka")
    sleep(3)
    let found = springboard.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH 'Fortka'"))
    let row = found.allElementsBoundByIndex.last { $0.isHittable && $0.frame.minY > 120 }
    guard let row else { return look("widget-3-\(name)") }
    row.tap()
    sleep(3)
    for i in 0..<max(page, last) {
      springboard.swipeLeft()
      sleep(2)
      if last > 0 { shot("widget-6-lista-\(i + 2)") }
    }
    for _ in 0..<max(last - page, 0) {
      springboard.swipeRight()
      sleep(1)
    }
    shot("widget-4-\(name)")
    if !press(["Agregar widget", "Añadir widget", "Add Widget"], name) { look("widget-4-\(name)") }
    sleep(3)
    _ = press(["Listo", "OK", "Done"], name)
  }

  /// Toca en el sistema el botón que diga una de esas, aunque traiga un signo adelante.
  @MainActor func press(_ labels: [String], _ what: String) -> Bool {
    for label in labels {
      let named = NSPredicate(format: "label ENDSWITH[c] %@", label)
      let button = springboard.buttons.matching(named).allElementsBoundByIndex.last { $0.isHittable }
      if let button {
        button.tap()
        sleep(1)
        return true
      }
    }
    note("\(what): FALTA \(labels[0])")
    return false
  }

  /// La foto y todo lo que hay en la pantalla del sistema, para saber qué cambió de nombre.
  @MainActor func look(_ name: String) {
    shot(name)
    let file = URL(fileURLWithPath: folder).appendingPathComponent("\(name).txt")
    try? springboard.debugDescription.write(to: file, atomically: true, encoding: .utf8)
  }
}
