# Domain Deployment

Deploy and configure Check on domain-joined or Intune-managed Windows devices for both Chrome and Edge, using Intune, Group Policy, or a CIPP baseline.

{% tabs %}
{% tab title="Intune" %}
The simplest method of Intune deployment is a Win32 app built from three PowerShell scripts: one to deploy, one to remove, and one to detect.

## Generate the scripts

{% stepper %}
{% step %}
### Download the setup script

Download a copy of `Setup-Windows-Chrome-and-Edge.ps1` from the Check repository on GitHub.

<a href="https://raw.githubusercontent.com/CyberDrain/Check/refs/heads/main/enterprise/Setup-Windows-Chrome-and-Edge.ps1" class="button primary">Download script</a>
{% endstep %}

{% step %}
### Run the setup script

Run the script in PowerShell on your own computer. It downloads the latest deployment, removal, and detection scripts from GitHub, so the computer needs internet access.
{% endstep %}

{% step %}
### Answer the prompts

The script asks for each setting in turn, grouped as **Extension Configuration Settings**, **CIPP Reporting**, **Generic Webhook Settings**, **URL Allowlist**, and **Custom Branding Settings**. Press Enter to accept the default shown in brackets. On/off settings take `0` or `1`, and lists such as the URL allowlist, protected domains, and webhook event types take one value per line, finishing with a blank line.

The CIPP server URL and tenant are only asked for when you enable CIPP reporting, and the webhook URL and event types only when you enable the generic webhook. Text values cannot contain double quotes.

When you leave the protected domains list blank, domain squatting detection protects the domains in the URL allowlist instead.
{% endstep %}

{% step %}
### Choose the output folder

Enter the folder to write the scripts to, or press Enter to use the current folder. The script creates the folder if it does not exist, then writes:

* `Deploy-Windows-Chrome-and-Edge.ps1`
* `Remove-Windows-Chrome-and-Edge.ps1`
* `Detect-Windows-Chrome-and-Edge.ps1`

The deployment and detection scripts both carry the values you entered, so the detection script can confirm the extension is configured exactly as deployed.
{% endstep %}
{% endstepper %}

{% hint style="info" %}
You can also download the three scripts directly from the Check GitHub repository and edit the configuration variables by hand. Set identical values in both `Deploy-Windows-Chrome-and-Edge.ps1` and `Detect-Windows-Chrome-and-Edge.ps1`, or Intune reinstalls the app on every check.
{% endhint %}

## Add the app to Intune

You need:

* Microsoft Intune admin access
* The [Microsoft Win32 Content Prep Tool](https://github.com/microsoft/Microsoft-Win32-Content-Prep-Tool) (`IntuneWinAppUtil.exe`) to package the scripts as an `.intunewin` file

{% stepper %}
{% step %}
### Package the scripts

Intune Win32 apps require an `.intunewin` package. Place your three configured scripts in a folder, then run:

```powershell
.\IntuneWinAppUtil.exe -c "C:\path\to\scripts\folder" -s "Deploy-Windows-Chrome-and-Edge.ps1" -o "C:\path\to\output"
```

This creates `Deploy-Windows-Chrome-and-Edge.intunewin`.
{% endstep %}

{% step %}
### Create the Win32 app

1. Open the [Microsoft Intune admin center](https://intune.microsoft.com).
2. Go to **Apps** > **Windows**.
3. Select **Add**, choose **Windows app (Win32)**, then **Select**.
4. Upload the `.intunewin` file you created.
{% endstep %}

{% step %}
### Enter the app information

| Field       | Value                                                                                                        |
| ----------- | ------------------------------------------------------------------------------------------------------------ |
| Name        | `Check by CyberDrain - Browser Extension`                                                                    |
| Description | `Deploys and configures the Check by CyberDrain phishing protection extension for Chrome and Edge browsers.` |
| Publisher   | Your company name or `CyberDrain`                                                                            |
{% endstep %}

{% step %}
### Configure the program

| Field                   | Value                                                                             |
| ----------------------- | --------------------------------------------------------------------------------- |
| Install command         | `powershell.exe -ExecutionPolicy Bypass -File Deploy-Windows-Chrome-and-Edge.ps1` |
| Uninstall command       | `powershell.exe -ExecutionPolicy Bypass -File Remove-Windows-Chrome-and-Edge.ps1` |
| Install behavior        | **System**                                                                        |
| Device restart behavior | **No specific action**                                                            |
{% endstep %}

{% step %}
### Set the requirements

| Field                         | Value                                                   |
| ----------------------------- | ------------------------------------------------------- |
| Operating system architecture | **64-bit**                                              |
| Minimum operating system      | **Windows 10 1607** (or your minimum supported version) |
{% endstep %}

{% step %}
### Add the detection rule

Under **Detection rules**, select **Use a custom detection script**, upload `Detect-Windows-Chrome-and-Edge.ps1`, and set:

| Field                                          | Value  |
| ---------------------------------------------- | ------ |
| Run script as 32-bit process on 64-bit clients | **No** |
| Enforce script signature check                 | **No** |

Keep **Run script as 32-bit process on 64-bit clients** set to **No**. The script reads values under `HKLM:\SOFTWARE\Policies\`, and as a 32-bit process it could read the redirected `WOW6432Node` location instead and report the app as missing.

The detection script checks every registry value the deployment script writes, for both Chrome and Edge, including the exact entries in the URL allowlist, protected domains, and webhook event lists. It exits with code `0` when everything matches (app detected) and code `1` at the first value that is missing or different (app not detected, so Intune reinstalls it).
{% endstep %}

{% step %}
### Assign the app

1. Under **Assignments**, select **Add group** under **Required**.
2. Choose your target:
   * **All devices** deploys to every Intune-managed Windows device.
   * **All users** deploys to devices used by any licensed user.
   * **Select groups** deploys to specific Microsoft Entra ID groups.
3. Select **Review + create**, then **Create**.
{% endstep %}
{% endstepper %}

## Update settings

To change extension settings, for example to turn on page blocking or update branding:

1. Run the setup script again with the new values, or edit the same variables in both the `Deploy-` and `Detect-` scripts.
2. Package the scripts again with `IntuneWinAppUtil.exe`.
3. In Intune, update the existing app with the new package, or delete it and create it again.
4. If you updated the existing app, also upload the new `Detect-Windows-Chrome-and-Edge.ps1` under **Detection rules**. Intune keeps the detection script separately from the package, so replacing the package alone leaves the old script in place, and Intune keeps reporting the old configuration as installed.

Devices still carry the old values, so the new detection script reports the app as not installed and Intune redeploys it with the updated configuration.

## Uninstall

* **Change the assignment:** in Intune, change the app assignment from **Required** to **Uninstall**. Intune runs `Remove-Windows-Chrome-and-Edge.ps1` on the targeted devices.
* **Delete the app:** deleting the app from Intune stops management but does not remove the registry values from devices that already have them.

For what the removal script removes, see [Chrome and Edge (Windows)](../../../removal/windows/chrome-edge.md).

## Troubleshooting

<details>

<summary>The setup script says an expected pattern was not found</summary>

The scripts it downloaded from GitHub no longer match the version of the setup script you are running, and it stops without writing any files. Download the latest setup script and run it again.

</details>

<details>

<summary>The extension does not appear after deployment</summary>

Check that the install command ran as **System**, not as the user. Confirm the registry keys exist under `HKLM:\SOFTWARE\Policies\Google\Chrome\ExtensionSettings\` and `HKLM:\SOFTWARE\Policies\Microsoft\Edge\ExtensionSettings\`.

</details>

<details>

<summary>Intune keeps reinstalling the app</summary>

The values in the detection script do not match what the deployment script wrote. Make sure both scripts carry identical configuration values.

</details>

<details>

<summary>The detection script reports the app as not installed</summary>

Run the detection script manually as Administrator on a test device. It stops at the first mismatch and prints the browser, the registry location, the value name, and the expected and actual values.

</details>
{% endtab %}

{% tab title="Group Policy" %}
The Check administrative templates add Group Policy settings that install Check in Chrome and Edge and configure every managed setting.

## Install the templates

{% stepper %}
{% step %}
### Download the files

Download the following files from the Check repository on GitHub:

* [Deploy-ADMX.ps1](https://github.com/CyberDrain/Check/blob/main/enterprise/Deploy-ADMX.ps1)
* [Check-Extension.admx](https://github.com/CyberDrain/Check/blob/main/enterprise/admx/Check-Extension.admx)
* [Check-Extension.adml](https://github.com/CyberDrain/Check/blob/main/enterprise/admx/en-US/Check-Extension.adml)

Keep the same folder layout as the repository: `Deploy-ADMX.ps1` in a folder, `Check-Extension.admx` in an `admx` folder beside it, and `Check-Extension.adml` in `admx\en-US`.
{% endstep %}

{% step %}
### Run the deployment script

Run `Deploy-ADMX.ps1` from an elevated PowerShell session.

| Command                                   | Installs the templates to                                    |
| ----------------------------------------- | ------------------------------------------------------------ |
| `.\Deploy-ADMX.ps1`                       | This computer only (`%SystemRoot%\PolicyDefinitions`)        |
| `.\Deploy-ADMX.ps1 -Scope Domain`         | The domain's central store in SYSVOL, for every domain controller |

With `-Scope Domain`, the script uses the domain of the signed-in user. Add `-DomainName contoso.com` to choose another. Add `-Uninstall` to either command to remove the templates.
{% endstep %}

{% step %}
### Create the policy

Open Group Policy Management, create or edit a Group Policy Object, and go to **Computer Configuration** > **Policies** > **Administrative Templates** > **CyberDrain** > **Check - Phishing Protection**. Settings for each browser are in the **Microsoft Edge** and **Google Chrome** folders.

![](<../../../.gitbook/assets/image (2).png>)
{% endstep %}
{% endstepper %}

## Available policies

Both browser folders contain the same policies; the Chrome versions end in `(Chrome)`. Configure each browser your users have.

Enable **Configure Check extension installation (Edge)** or **Configure Check extension installation (Chrome)** to install Check. It force-installs the extension so users cannot remove it, keeps it updated from the browser's store, and pins it to the toolbar. The remaining policies set Check's options:

| Policy                                                   | Policy key                          |
| -------------------------------------------------------- | ----------------------------------- |
| Display security notifications                           | `showNotifications`                 |
| Show valid page badge                                    | `enableValidPageBadge`              |
| Valid page badge timeout                                 | `validPageBadgeTimeout`             |
| Enable page blocking                                     | `enablePageBlocking`                |
| Block device code sign-in                                | `blockDeviceCodeFlow`               |
| Block ClickFix attacks                                   | `blockClickFix`                     |
| Enable CIPP reporting                                    | `enableCippReporting`               |
| CIPP server URL                                          | `cippServerUrl`                     |
| CIPP tenant identifier                                   | `cippTenantId`                      |
| Enable generic webhook                                   | `genericWebhook.enabled`            |
| Generic webhook URL                                      | `genericWebhook.url`                |
| Generic webhook event types                              | `genericWebhook.events`             |
| Custom detection rules URL                               | `customRulesUrl`                    |
| Detection rules update interval                          | `updateInterval`                    |
| URL allowlist (URLs with wildcards or regex patterns)    | `urlAllowlist`                      |
| Enable domain squatting detection                        | `domainSquatting.enabled`           |
| Domain squatting protected domains                       | `domainSquatting.protectedDomains`  |
| Company name                                             | `customBranding.companyName`        |
| Product name                                             | `customBranding.productName`        |
| Support email address                                    | `customBranding.supportEmail`       |
| Support URL                                              | `customBranding.supportUrl`         |
| Privacy URL                                              | `customBranding.privacyPolicyUrl`   |
| About URL                                                | `customBranding.aboutUrl`           |
| Primary theme color                                      | `customBranding.primaryColor`       |
| Company logo URL                                         | `customBranding.logoUrl`            |
| Enable debug logging                                     | `enableDebugLogging`                |

Supported webhook event types are listed in [Webhooks](../../../webhooks.md).
{% endtab %}

{% tab title="CIPP Baseline" %}
A CIPP baseline can deploy Check for you with the **Deploy Check by CyberDrain Browser Extension** standard. It works the same way as the method on the **Intune** tab, but CIPP builds the scripts, installs the app, and creates the detection script. When you change the extension's settings in the baseline, CIPP redeploys the app with the new settings on its next run. With **Enable CIPP reporting** on, Check reports to your CIPP instance under the tenant it was deployed to, so there is no server URL or tenant to enter.

## Deploy with a baseline

{% stepper %}
{% step %}
### Open a baseline

In CIPP, open **Baselines** and create a baseline, or edit one that is already assigned to the tenants you want to protect.
{% endstep %}

{% step %}
### Add the standard

In a stage, select **Add Standards** and add **Deploy Check by CyberDrain Browser Extension**, listed under **Intune Standards**.
{% endstep %}

{% step %}
### Configure and save

Set the extension's settings on the standard, turn on **Automatically fix this when the setting drifts** so CIPP deploys the app, and save the baseline.
{% endstep %}
{% endstepper %}

{% hint style="info" %}
Baselines replace CIPP's classic Standards. If your CIPP still runs Standards, the same standard is available in a Standards template and deploys Check in the same way. See [Baselines](https://docs.cipp.app/user-documentation/tenant/baselines) and [Migrating from Standards](https://docs.cipp.app/user-documentation/tenant/baselines/migrating-from-standards) in the CIPP documentation.
{% endhint %}
{% endtab %}
{% endtabs %}
