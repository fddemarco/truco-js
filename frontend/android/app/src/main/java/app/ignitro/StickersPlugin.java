package app.ignitro;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;

/** Adding our stickers to WhatsApp, for src/lib/stickers/whatsapp.ts. */
@CapacitorPlugin(name = "Stickers")
public class StickersPlugin extends Plugin {

    /** The usual one and the one for businesses: a phone may have either, or both. */
    private static final String[] WHATSAPPS = { "com.whatsapp", "com.whatsapp.w4b" };

    /** Which of these packs are in WhatsApp already. */
    @PluginMethod
    public void added(PluginCall call) {
        try {
            JSArray added = new JSArray();
            for (Object id : call.getArray("ids", new JSArray()).toList()) {
                if (isAdded(id.toString())) added.put(id.toString());
            }
            call.resolve(new JSObject().put("ids", added));
        } catch (JSONException e) {
            call.reject("ids must be a list", e);
        }
    }

    /** WhatsApp shows the pack and asks. `outcome`: added, cancelled, or missing (no WhatsApp). */
    @PluginMethod
    public void add(PluginCall call) {
        String only = null;
        int apps = 0;
        for (String app : WHATSAPPS) {
            if (!isInstalled(app)) continue;
            apps++;
            only = app;
        }
        if (apps == 0) {
            answer(call, "missing");
            return;
        }
        Intent intent = new Intent("com.whatsapp.intent.action.ENABLE_STICKER_PACK")
            .putExtra("sticker_pack_id", call.getString("id"))
            .putExtra("sticker_pack_authority", StickersProvider.authority(getContext()))
            .putExtra("sticker_pack_name", call.getString("name"));
        if (apps == 1) intent.setPackage(only);
        try {
            startActivityForResult(call, apps == 1 ? intent : Intent.createChooser(intent, null), "back");
        } catch (ActivityNotFoundException e) {
            answer(call, "missing"); // too old to have stickers
        }
    }

    @ActivityCallback
    private void back(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        String wrong = data == null ? null : data.getStringExtra("validation_error");
        // What WhatsApp has is what counts: with a choice of two apps the answer may be lost.
        if (isAdded(call.getString("id"))) answer(call, "added");
        else if (wrong != null) call.reject(wrong);
        else answer(call, "cancelled");
    }

    private void answer(PluginCall call, String outcome) {
        call.resolve(new JSObject().put("outcome", outcome));
    }

    private boolean isInstalled(String app) {
        try {
            return getContext().getPackageManager().getApplicationInfo(app, 0).enabled;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }

    private boolean isAdded(String id) {
        for (String app : WHATSAPPS) {
            Uri ask = new Uri.Builder()
                .scheme("content")
                .authority(app + ".provider.sticker_whitelist_check")
                .appendPath("is_whitelisted")
                .appendQueryParameter("authority", StickersProvider.authority(getContext()))
                .appendQueryParameter("identifier", id)
                .build();
            try (Cursor answer = getContext().getContentResolver().query(ask, null, null, null, null)) {
                if (answer == null || !answer.moveToFirst()) continue;
                if (answer.getInt(answer.getColumnIndexOrThrow("result")) == 1) return true;
            } catch (RuntimeException e) {
                // That WhatsApp isn't there, or is too old to say.
            }
        }
        return false;
    }
}
