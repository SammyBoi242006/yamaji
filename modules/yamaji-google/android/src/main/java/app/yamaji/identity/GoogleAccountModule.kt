package app.yamaji.identity

import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.security.MessageDigest
import java.util.UUID

class GoogleAccountModule : Module() {
    override fun definition() = ModuleDefinition {
        Name("YamajiGoogle")

        AsyncFunction("chooseAccount") Coroutine { clientId: String ->
            val activity = requireNotNull(appContext.currentActivity)
            val nonce = UUID.randomUUID().toString()
            val digest = MessageDigest.getInstance("SHA-256").digest(nonce.toByteArray())
            val hashedNonce = digest.joinToString("") { "%02x".format(it) }
            val option = GetSignInWithGoogleOption.Builder(clientId).setNonce(hashedNonce).build()
            val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
            try {
                val credential = CredentialManager.create(activity).getCredential(activity, request).credential
                require(credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL)
                val token = GoogleIdTokenCredential.createFrom(credential.data).idToken
                mapOf("token" to token, "nonce" to nonce)
            } catch (_: GetCredentialCancellationException) {
                null
            }
        }

        AsyncFunction("clearSession") Coroutine { ->
            val context = requireNotNull(appContext.reactContext)
            CredentialManager.create(context).clearCredentialState(ClearCredentialStateRequest())
        }
    }
}
