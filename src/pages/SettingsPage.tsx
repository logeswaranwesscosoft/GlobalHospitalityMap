import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Settings, RotateCcw } from "lucide-react";
import { getSettings, saveSettings, resetSettings } from "@/services/settings.service";
import type { AppSettings } from "@/types";

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(getSettings);

  const update = (patch: Partial<AppSettings>) => {
    const merged = saveSettings(patch);
    setSettings(merged);
  };

  const handleReset = () => {
    const defaults = resetSettings();
    setSettings(defaults);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center gap-3">
          <Settings className="h-6 w-6 text-red-700" />
          <h1 className="text-2xl font-bold text-red-900">Settings</h1>
        </div>

        <div className="space-y-6">
          {/* Theme */}
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>Choose how the app looks.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Theme</Label>
                <div className="mt-2 flex gap-2">
                  {(["light", "dark", "system"] as const).map((t) => (
                    <Button
                      key={t}
                      size="sm"
                      variant={settings.theme === t ? "default" : "outline"}
                      onClick={() => update({ theme: t })}
                      className="capitalize"
                    >
                      {t}
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Map */}
          <Card>
            <CardHeader>
              <CardTitle>Map</CardTitle>
              <CardDescription>
                Customize the default map behavior.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Map Style</Label>
                <div className="mt-2 flex gap-2">
                  {(["standard", "satellite", "terrain"] as const).map((s) => (
                    <Button
                      key={s}
                      size="sm"
                      variant={settings.mapStyle === s ? "default" : "outline"}
                      onClick={() => update({ mapStyle: s })}
                      className="capitalize"
                    >
                      {s}
                    </Button>
                  ))}
                </div>
              </div>

              <Separator />

              <div>
                <Label htmlFor="zoom">Default Zoom: {settings.defaultZoom}</Label>
                <input
                  id="zoom"
                  type="range"
                  min={1}
                  max={18}
                  value={settings.defaultZoom}
                  onChange={(e) =>
                    update({ defaultZoom: Number(e.target.value) })
                  }
                  className="mt-2 w-full"
                />
              </div>
            </CardContent>
          </Card>

          {/* Language */}
          <Card>
            <CardHeader>
              <CardTitle>Language</CardTitle>
              <CardDescription>
                Select your preferred language.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                {[
                  { code: "en", label: "English" },
                  { code: "es", label: "Español" },
                  { code: "fr", label: "Français" },
                  { code: "de", label: "Deutsch" },
                  { code: "ja", label: "日本語" },
                ].map(({ code, label }) => (
                  <Button
                    key={code}
                    size="sm"
                    variant={settings.language === code ? "default" : "outline"}
                    onClick={() => update({ language: code })}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Reset */}
          <div className="flex justify-end">
            <Button variant="destructive" onClick={handleReset}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset to Defaults
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
