import Foundation
import Capacitor

// Miljöljudet (17 dec): slingorna med Sonniss-licens (bikupa, bikupa_nara) får inte ligga i webbpaketet, som publiceras på
// GitHub Pages och byts vid varje självuppdatering. De läggs i app-skalet som res/miljo → <App>.app/miljo/ och det här
// pluginet talar om var. JS: window.Capacitor.Plugins.Miljo.sokvag() → { sokvag: "/…/App.app/miljo/" } eller {} om mappen
// saknas; js/sound.js (sonnissPath) laddar då Capacitor.convertFileSrc("file://" + sokvag + "bikupa.m4a").
// INTE INKOPPLAT ÄNNU: se HANDOVER.md «Inför nästa bygge» (forbered.sh, XtoolPluginer.swift, xtool.yml).
@objc(MiljoPlugin)
public class MiljoPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "MiljoPlugin"
    public let jsName = "Miljo"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "sokvag", returnType: CAPPluginReturnPromise),
    ]

    @objc func sokvag(_ call: CAPPluginCall) {
        guard let url = Bundle.main.resourceURL?.appendingPathComponent("miljo", isDirectory: true),
              FileManager.default.fileExists(atPath: url.path) else { call.resolve([:]); return }
        call.resolve(["sokvag": url.path.hasSuffix("/") ? url.path : url.path + "/"])
    }
}
