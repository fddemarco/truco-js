package app.ignitro;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.content.res.AssetFileDescriptor;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import java.io.ByteArrayOutputStream;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Where WhatsApp reads our stickers from, when a player adds a pack and each time it changes. They
 * are the same files that the page shows, from static/stickers (frontend/scripts/stickers.mjs).
 * The paths and the columns are WhatsApp's: github.com/WhatsApp/stickers, under Android.
 */
public class StickersProvider extends ContentProvider {

    private static final String FOLDER = "public/stickers/";
    private static final String TRAY = "tray.png";

    private JSONArray packs;

    static String authority(Context context) {
        return context.getPackageName() + ".stickers";
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    /** metadata, metadata/[pack] or stickers/[pack]. */
    @Override
    public Cursor query(Uri uri, String[] columns, String where, String[] args, String order) {
        List<String> path = uri.getPathSegments();
        String what = path.isEmpty() ? "" : path.get(0);
        String id = path.size() > 1 ? path.get(1) : null;
        try {
            if (what.equals("metadata")) return packs(id);
            if (what.equals("stickers") && id != null) return stickers(id);
        } catch (IOException | JSONException e) {
            throw new IllegalStateException("the stickers can't be read", e);
        }
        throw new IllegalArgumentException("unknown: " + uri);
    }

    private Cursor packs(String id) throws IOException, JSONException {
        MatrixCursor rows = new MatrixCursor(
            new String[] {
                "sticker_pack_identifier",
                "sticker_pack_name",
                "sticker_pack_publisher",
                "sticker_pack_icon",
                "android_play_store_link",
                "ios_app_download_link",
                "sticker_pack_publisher_email",
                "sticker_pack_publisher_website",
                "sticker_pack_privacy_policy_website",
                "sticker_pack_license_agreement_website",
                "image_data_version",
                "whatsapp_will_not_cache_stickers",
                "animated_sticker_pack",
            }
        );
        // The way to the app from a sticker somebody received.
        String store = "https://play.google.com/store/apps/details?id=app.ignitro";
        for (int i = 0; i < all().length(); i++) {
            JSONObject pack = all().getJSONObject(i);
            if (id != null && !id.equals(pack.getString("id"))) continue;
            rows.addRow(
                new Object[] {
                    pack.getString("id"),
                    pack.getString("name"),
                    "Ignitro",
                    TRAY,
                    store,
                    "",
                    "",
                    "",
                    "",
                    "",
                    pack.getString("version"),
                    0,
                    pack.getBoolean("animated") ? 1 : 0,
                }
            );
        }
        return rows;
    }

    private Cursor stickers(String id) throws IOException, JSONException {
        MatrixCursor rows = new MatrixCursor(
            new String[] { "sticker_file_name", "sticker_emoji", "sticker_accessibility_text" }
        );
        JSONArray stickers = stickersOf(id);
        for (int i = 0; i < stickers.length(); i++) {
            JSONObject sticker = stickers.getJSONObject(i);
            rows.addRow(
                new Object[] {
                    sticker.getString("file"),
                    sticker.getJSONArray("emojis").join(",").replace("\"", ""),
                    sticker.getString("text"),
                }
            );
        }
        return rows;
    }

    /** stickers_asset/[pack]/[file]: only what a pack has, never another file of the app. */
    @Override
    public AssetFileDescriptor openAssetFile(Uri uri, String mode) throws FileNotFoundException {
        List<String> path = uri.getPathSegments();
        try {
            if (
                mode.equals("r") &&
                path.size() == 3 &&
                path.get(0).equals("stickers_asset") &&
                isIn(path.get(1), path.get(2))
            ) return getContext().getAssets().openFd(FOLDER + path.get(1) + "/" + path.get(2));
        } catch (IOException | JSONException e) {
            throw (FileNotFoundException) new FileNotFoundException(uri.toString()).initCause(e);
        }
        throw new FileNotFoundException(uri.toString());
    }

    private boolean isIn(String id, String file) throws IOException, JSONException {
        JSONArray stickers = stickersOf(id);
        if (file.equals(TRAY)) return stickers.length() > 0;
        for (int i = 0; i < stickers.length(); i++) {
            if (file.equals(stickers.getJSONObject(i).getString("file"))) return true;
        }
        return false;
    }

    private JSONArray stickersOf(String id) throws IOException, JSONException {
        for (int i = 0; i < all().length(); i++) {
            JSONObject pack = all().getJSONObject(i);
            if (id.equals(pack.getString("id"))) return pack.getJSONArray("stickers");
        }
        return new JSONArray();
    }

    private synchronized JSONArray all() throws IOException, JSONException {
        if (packs == null) {
            try (InputStream in = getContext().getAssets().open(FOLDER + "packs.json")) {
                ByteArrayOutputStream text = new ByteArrayOutputStream();
                byte[] some = new byte[8192];
                for (int n = in.read(some); n > 0; n = in.read(some)) text.write(some, 0, n);
                packs = new JSONArray(text.toString("UTF-8"));
            }
        }
        return packs;
    }

    @Override
    public String getType(Uri uri) {
        List<String> path = uri.getPathSegments();
        if (path.size() == 3) return path.get(2).equals(TRAY) ? "image/png" : "image/webp";
        String what = path.isEmpty() ? "" : path.get(0);
        String kind = path.size() == 2 && what.equals("metadata") ? "item" : "dir";
        return "vnd.android.cursor." + kind + "/vnd." + uri.getAuthority() + "." + what;
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        throw new UnsupportedOperationException();
    }

    @Override
    public int delete(Uri uri, String where, String[] args) {
        throw new UnsupportedOperationException();
    }

    @Override
    public int update(Uri uri, ContentValues values, String where, String[] args) {
        throw new UnsupportedOperationException();
    }
}
