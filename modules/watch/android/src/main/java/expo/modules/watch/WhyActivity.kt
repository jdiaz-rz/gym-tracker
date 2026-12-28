package expo.modules.watch

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle

/** Lleva a Ajustes > Tu reloj, donde dice qué se lee y para qué. */
class WhyActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("gym://ajuste/reloj")).setPackage(packageName))
    finish()
  }
}
