# Chrome and Edge (Windows)

To fully remove Check's managed enterprise configuration from Windows endpoints, use the uninstall script instead of deleting registry values by hand.

For both Chrome and Edge, the script removes every policy value created during deployment, including nested settings such as domain squatting, webhook, branding, and allowlist values. It also removes the extension's installation entry, including the force-install and toolbar pin settings. Running it on an endpoint that is already clean does no harm: it reports each item as already removed.

When you deployed Check through Intune, change the app assignment to **Uninstall** instead, and Intune runs the same script for you. See [Domain Deployment](../../deployment/chrome-edge-deployment-instructions/windows/domain-deployment.md).

## Uninstall script

{% stepper %}
{% step %}
### Run the script

Download the script and run it as Administrator on the target endpoint.

<a href="https://raw.githubusercontent.com/CyberDrain/Check/refs/heads/main/enterprise/Remove-Windows-Chrome-and-Edge.ps1" class="button primary">Download the Uninstall Script from GitHub</a>
{% endstep %}

{% step %}
### Restart the browsers

Restart Chrome and Edge so they refresh their policies.
{% endstep %}
{% endstepper %}

Run the script before redeploying when you test policy changes, so you start from a clean baseline.
