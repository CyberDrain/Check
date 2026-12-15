# Device Code and ClickFix Protection

Check blocks two common tricks that get people to hand their account or their computer to an attacker without ever typing a password into a fake page. Both protections are turned on by default.

## Device Code Sign-in

Microsoft lets people sign in to devices without a keyboard, such as TVs and conference room systems, by entering a short code at **microsoft.com/devicelogin**. Attackers abuse this: they generate a code themselves, then send it to a user with a message such as "enter this code to view the shared document". When the user enters the code and signs in, the attacker is signed in as that user, with no fake page and no stolen password involved.

When this protection is on, Check blocks the device code sign-in page so the code cannot be entered.

Turn it off only if your users sign in to devices or tools with device codes, for example Teams Rooms devices, smart TVs, or command-line tools such as the Azure CLI.

## ClickFix Attacks

ClickFix (also called fake CAPTCHA) pages show a message such as "Verify you are human" or "Fix this error", then quietly copy a command to the clipboard and tell the user to press **Windows + R**, paste and press Enter. Some versions ask the user to paste into the File Explorer address bar or a terminal instead. The pasted command installs malware.

When this protection is on, Check blocks the page and replaces the copied command with a harmless warning, so pasting it does nothing.

## What the User Sees

When either protection is triggered, the user sees the Check block page explaining that the page was blocked to protect them.

## Alerts and Reporting

Both blocks are reported like any other blocked page: they appear in the Activity Logs, are sent to CIPP when CIPP reporting is enabled (as `clickfix_blocked` or `device_code_flow_blocked`, picked up by CIPP's Check extension alert), and are sent to your generic webhook for the **Page Blocked** and **Detection Alerts** events.

## Turning a Protection Off

Both protections also stop when **Enable Page Blocking** is turned off.

### On a single computer

If the extension is not managed by your organization, open the Check options page and go to **General**. Turn off **Block Device Code Sign-in** or **Block ClickFix Attacks**.

### Through policy

When Check is deployed by policy, the toggles are set by your IT team and cannot be changed on the options page. Use these policy settings (both default to enabled):

| Setting | Policy key | Turn off with |
|---------|-----------|---------------|
| Block Device Code Sign-in | `blockDeviceCodeFlow` | `false` (or `0` in the Windows registry) |
| Block ClickFix Attacks | `blockClickFix` | `false` (or `0` in the Windows registry) |

These are available in the Group Policy templates (ADMX), the Windows deployment scripts, the macOS configuration profile and the Firefox `policies.json`. See the [Chrome/Edge](../deployment/chrome-edge-deployment-instructions/README.md) and [Firefox](../deployment/firefox-deployment.md) deployment guides.
