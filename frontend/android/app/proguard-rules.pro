# What R8 has to leave alone (build.gradle). Capacitor and Google's libraries bring their own rules,
# which keep every plugin, ours included.

# A crash in Play Console says its line; the bundle carries the names that R8 changed.
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
