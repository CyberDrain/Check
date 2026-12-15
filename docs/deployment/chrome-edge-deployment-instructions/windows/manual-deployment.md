# Manual Deployment

Deploy Check to a single Windows endpoint, or through your RMM, with the deployment script, or sideload it for development.

{% tabs %}
{% tab title="PowerShell" %}
Edit the deployment script, then copy it to your RMM's scripting engine or run it directly on the endpoint as Administrator to deploy Check.

{% hint style="info" %}
The script deploys the extension to both Chrome and Edge. Deploy it to both browsers even if you standardise on one, so users stay protected if they open the other browser.
{% endhint %}

* Review the variables in the Extension Configuration Settings, Generic Webhook Settings, and Custom Branding Settings sections and set them to the values you want. The values already in the script are the defaults, so any you leave unchanged apply the default.
* If your RMM can define variables in its scripting interface, you can remove these sections from the script and define the same variables in the RMM instead.
* To turn on domain squatting detection, set `$domainSquattingEnabled` to `1` and list the domains to protect in `$protectedDomains`. When `$protectedDomains` is empty, the domains in `$urlAllowlist` are protected instead.
* To send events to a webhook, set `$enableGenericWebhook` to `1` and configure `$webhookUrl` and `$webhookEvents`. Supported events are listed in [Webhooks](../../../webhooks.md).
* `$forceToolbarPin` pins Check to the browser toolbar by default. Set it to `0` to leave pinning to the user.

<a href="https://raw.githubusercontent.com/CyberDrain/Check/refs/heads/main/enterprise/Deploy-Windows-Chrome-and-Edge.ps1" class="button primary">Download the Script from GitHub</a>
{% endtab %}

{% tab title="Sideload" %}
Developers who wish to test their code changes can sideload the extension in their browser.

{% stepper %}
{% step %}
## Get the code

Fork the repository and clone your fork.
{% endstep %}

{% step %}
## Load the extension

Open `chrome://extensions` or `edge://extensions`, turn on **Developer mode**, and select **Load unpacked**. Select the repository root.
{% endstep %}

{% step %}
## Reload after changes

Reload the extension after making changes.
{% endstep %}
{% endstepper %}
{% endtab %}
{% endtabs %}
