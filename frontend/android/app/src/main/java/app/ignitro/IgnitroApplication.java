package app.ignitro;

import android.app.Application;
import android.content.Context;
import com.google.android.gms.games.PlayGamesSdk;

/** Google Play Games has to start with the app: it signs in by itself whoever already uses it. */
public class IgnitroApplication extends Application {

    @Override
    public void onCreate() {
        super.onCreate();
        if (hasPlayGames(this)) PlayGamesSdk.initialize(this);
    }

    /** Whether this build has its number there (build.gradle). Without it, it can't be asked. */
    static boolean hasPlayGames(Context context) {
        return !context.getString(R.string.game_services_project_id).isEmpty();
    }
}
