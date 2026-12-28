package app.ignitro;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(GoogleSignInPlugin.class);
        registerPlugin(PlayGamesPlugin.class);
        registerPlugin(StickersPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
