import { HydratedRouter } from "react-router/dom";
import { startTransition } from "react";
import { hydrateRoot } from "react-dom/client";
import { startSchoolMissionSync } from "../src/lib/schoolMissionSync.js";
import { gameSync } from "../src/lib/gameSync.js";
import { armCoinWallet, loadWallet } from "../src/lib/coinWallet.js";
import { updateSW } from "../src/lib/pwaUpdate.js";
import { startAppUpdateWatcher } from "../src/lib/appUpdate.js";
import { installPreloadErrorHandler } from "../src/lib/chunkRecovery.js";

// Toan bo khoi dong phu cua src/main.jsx cu (dong bo offline, tui xu,
// service worker, tu phat hien ban build moi) — trong build React Router
// entry nay thay main.jsx nen phai chay du o day.
installPreloadErrorHandler();
startSchoolMissionSync();
gameSync.startAutoSync(30000);
armCoinWallet();
loadWallet();
updateSW(true);
startAppUpdateWatcher();

startTransition(() => {
  hydrateRoot(document, <HydratedRouter />);
});
