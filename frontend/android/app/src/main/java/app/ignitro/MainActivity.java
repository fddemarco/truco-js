package app.ignitro;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        Accounts.register(this);
        registerPlugin(PlayGamesPlugin.class);
        registerPlugin(StickersPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
