package app.ignitro;

/** Signing in with Google, in the builds that have accounts (build.gradle). */
final class Accounts {

    private Accounts() {}

    static void register(MainActivity app) {
        app.registerPlugin(GoogleSignInPlugin.class);
    }
}
