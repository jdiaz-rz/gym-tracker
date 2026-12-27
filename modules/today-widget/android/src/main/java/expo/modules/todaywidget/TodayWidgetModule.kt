package expo.modules.todaywidget

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class TodayWidgetModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("TodayWidget")

    Function("update") { content: String ->
      val context = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()
      WidgetContent.save(context, content)
      TodayWidget.refresh(context)
    }

    Function("pin") { TodayWidget.pin(appContext.reactContext ?: throw Exceptions.ReactContextLost()) }
  }
}
