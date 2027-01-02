/** Runs before any page's code is loaded, so the stores it puts right haven't been read yet. */
import { renameStored } from "$lib/renamed";

renameStored();
