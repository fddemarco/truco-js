package app.ignitro;

import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.games.AchievementsClient;
import com.google.android.gms.games.AuthenticationResult;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.achievement.Achievement;
import com.google.android.gms.games.achievement.AchievementBuffer;
import com.google.android.gms.tasks.Task;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONException;

/** Google Play Games' achievements, for src/lib/achievements/play.ts. */
@CapacitorPlugin(name = "PlayGames")
public class PlayGamesPlugin extends Plugin {

    @PluginMethod
    public void connected(PluginCall call) {
        if (has(call)) answer(call, PlayGames.getGamesSignInClient(getActivity()).isAuthenticated());
    }

    /** Google Play's own screen to sign in. */
    @PluginMethod
    public void connect(PluginCall call) {
        if (has(call)) answer(call, PlayGames.getGamesSignInClient(getActivity()).signIn());
    }

    /** Give the player those they don't have yet, so that nothing is announced twice. */
    @PluginMethod
    public void unlock(PluginCall call) {
        if (!has(call)) return;
        Set<String> wanted;
        try {
            JSArray ids = call.getArray("ids", new JSArray());
            List<String> list = ids.toList();
            wanted = new HashSet<>(list);
        } catch (JSONException e) {
            call.reject("ids must be a list", e);
            return;
        }
        AchievementsClient achievements = PlayGames.getAchievementsClient(getActivity());
        achievements
            .load(false)
            .addOnSuccessListener(data -> {
                AchievementBuffer all = data.get();
                if (all != null) {
                    for (Achievement each : all) {
                        if (
                            wanted.contains(each.getAchievementId()) &&
                            each.getState() != Achievement.STATE_UNLOCKED
                        ) achievements.unlock(each.getAchievementId());
                    }
                    all.release();
                }
                call.resolve();
            })
            .addOnFailureListener(e -> call.reject("couldn't read the achievements", e));
    }

    /** Google Play's own list. */
    @PluginMethod
    public void show(PluginCall call) {
        if (!has(call)) return;
        PlayGames.getAchievementsClient(getActivity())
            .getAchievementsIntent()
            // For a result nobody uses: it is how Google Play knows who opens it.
            .addOnSuccessListener(intent -> startActivityForResult(call, intent, "closed"))
            .addOnFailureListener(e -> call.reject("couldn't open the achievements", e));
    }

    @ActivityCallback
    private void closed(PluginCall call, ActivityResult result) {
        if (call != null) call.resolve();
    }

    private boolean has(PluginCall call) {
        boolean has = IgnitroApplication.hasPlayGames(getContext());
        if (!has) call.unavailable("this build has no Google Play Games");
        return has;
    }

    private void answer(PluginCall call, Task<AuthenticationResult> asked) {
        asked.addOnCompleteListener(task -> {
            boolean connected = task.isSuccessful() && task.getResult().isAuthenticated();
            call.resolve(new JSObject().put("connected", connected));
        });
    }
}
