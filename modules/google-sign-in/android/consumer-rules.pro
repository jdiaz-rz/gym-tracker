# Se carga por su nombre: sin esto, la versión final la quita y no se puede entrar.
-if class androidx.credentials.CredentialManager
-keep class androidx.credentials.playservices.** { *; }
