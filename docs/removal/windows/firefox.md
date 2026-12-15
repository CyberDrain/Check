---
description: Remove Check and its managed settings from Firefox on Windows
---

# Firefox (Windows)

Firefox reads Check's installation and settings from its `policies.json` file, so removal is a change to that file. The Chrome and Edge uninstall script does not touch Firefox.

## Remove Check From the Policy File

1. Open `%ProgramFiles%\Mozilla Firefox\distribution\policies.json` as an administrator.
2. Remove Check's `.xpi` URL from `Extensions.Install`, remove `check@cyberdrain.com` from `Extensions.Locked`, and remove the `check@cyberdrain.com` entry from `ExtensionSettings`.
3. Remove the `check@cyberdrain.com` entry from `3rdparty.Extensions` to clear Check's managed settings.
4. To uninstall Check from the device, add its ID to `Extensions.Uninstall`:

    ```json
    {
      "policies": {
        "Extensions": {
          "Uninstall": ["check@cyberdrain.com"]
        }
      }
    }
    ```
5. Restart Firefox so it reads the updated policies.
6. Open `about:policies` to confirm the Check entries are gone, and `about:addons` to confirm the extension is no longer installed.

For the policy file format and the other settings it holds, see [Firefox Deployment](../../deployment/firefox-deployment.md).
