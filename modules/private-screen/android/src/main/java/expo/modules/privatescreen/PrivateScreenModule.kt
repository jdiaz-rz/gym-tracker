package expo.modules.privatescreen

import android.view.WindowManager
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class PrivateScreenModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GymPrivateScreen")

    AsyncFunction("hide") { on: Boolean ->
      appContext.currentActivity?.window?.let {
        if (on) it.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        else it.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
      }
      Unit
    }.runOnQueue(Queues.MAIN)
  }
}
