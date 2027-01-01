# Getting started

This guide assumes that you already run a hydrus client. If you don't, follow the [official installation guide](https://hydrusnetwork.github.io/hydrus/getting_started_installing.html), or try it with Docker:

```shell
docker run --name hydrusclient -d -p 5800:5800 -p 5900:5900 -p 45869:45869 ghcr.io/hydrusnetwork/hydrus:latest
```

The hydrus interface is then at <http://localhost:5800/>. This container keeps its data inside itself: add a volume to keep it for good.

You also need a running copy of Tucana: see [Self-hosting](./self-hosting.md).

## Overview

Here's what you will need to do to get Tucana working with hydrus network:

- Create an API key in hydrus network
- Configure and enable the hydrus network client API
- Determine how to access the hydrus network client API from your browser
- **Bypass security warnings in your browser**
- Log into Tucana using your API key

## Create an API key

Tucana can ask hydrus for a key when you log in: see [Log in](#log-in). To do that, skip this section.

Otherwise, use the hydrus client UI to create an API key for Tucana. To create an API key, first enter the review services window by going to the services → review services menu from the main menu bar.

![Screenshot showing the services → review services menu item selected.](./assets/review-services.png)

Navigate to local → client api → client api in the tab hierarchy. Click the add button, then select &ldquo;manually&rdquo;.

![Review services window showing the local → client api → client api tab, with the add button clicked and manually selected.](./assets/client-api-add-key.png)

You don't need to modify the default permissions unless you are concerned about granting Tucana too much access, so you can keep the default "permits everything" options. You can copy the access key, then save it by clicking apply. **Make note of the access key, since you'll need it to log in.**

![Edit api access permissions window for a new API key after selecting the add manually item.](./assets/edit-key-permissions.png)

## Configure the client API

You need to enable the client API service and ensure that the port it is opened on is accessible to your browser. Firstly, access the services → manage services menu from the main menu bar.

![Screenshot showing the services → manage services menu item selected.](./assets/manage-services.png)

In the manage services window, either double click &ldquo;client api&rdquo;, or select it and then select the edit button.

![Screenshot showing the manage services window with client api selected.](./assets/manage-services-window.png)

Enable the service. Optionally, configure it as needed:

- Allow non-local connections, unless you are sure you don't need this.

- Enable CORS headers, if you are not self-hosting and using server-mode.

- **Enable use HTTPS**, if you are not self-hosting and using server-mode. This is not strictly necessary, but it usually makes life easier.

Then click &ldquo;apply&rdquo;.

![Screenshot showing the edit service window with client api.](./assets/edit-service.png)

## Access the client API

Tucana needs to be able to access your hydrus client API port using your web browser, so you need to find the correct URL to access the client API with.

- **If the hydrus client is running on the same machine**, usually you can access the port directly via localhost, i.e. <https://localhost:45869>

- **If the hydrus client is running on another machine in the same local network**, you may be able to access it via the machine's local network IP address. You may need to ensure that any firewalls on the local machine allow incoming traffic on the port.

- **If you want to access a hydrus client over the internet**, you may need a more complicated setup.
    - You can use port forwarding with a home router to expose a port on your home internet IP address, if your home internet has a dedicated port. You will need to find the administration interface for your router, which is generally accessible at a location like <http://192.168.1.1> or <http://192.168.0.1>.

    - You can use a VPN connection to bridge computers on different networks together so that they can access each other as if they are on a local network together. For example, you can use [Tailscale](https://tailscale.com/) on the machine running the hydrus client and the machine accessing Tucana from a browser, or you can set up a Wireguard VPN yourself. If you're using Tailscale, you'll need to use the Tailscale IP or hostname to access your hydrus client API port.

- **If you run the Tucana server in server mode**, you can expose Tucana instead and keep hydrus client only accessible locally.

In any case, you will be able to verify if your API server is accessible by trying to navigate to it directly. Once you can access this page, you should be able to use Tucana.

**Note:** If you use the wrong scheme (i.e. if you use `http://...` when use https is checked) you may receive a cryptic error. Try flipping between `http://...` and `https://...` if this happens.

You should be able to use <https://localhost:45869> as the client API URL. **Important: The hydrus network client API will be considered insecure by your browser, so please bypass the security warning when visiting the client API page before attempting to use Tucana.** Tucana can not bypass your browser's security functions and will silently fail if the API URL is considered insecure.

Now that you have found the URL to use to access your hydrus network client API and bypassed any security warnings, you can now log in.

## Log in

Open Tucana and enter your client API URL, which you should have just determined. Then give Tucana an API key, in one of two ways:

- **Ask hydrus**: in the review services window of hydrus, go to local → client api → client api, click the add button, then select &ldquo;from api request&rdquo;. Leave that window open, click &ldquo;Request access&rdquo; in Tucana, then approve the request in hydrus.

- **Paste a key**: paste the client API key that you created in the first step.

**Note**: Most of these steps only need to be performed once, but you will need to manually bypass any security warnings accessing your hydrus network client API in each web browser you use.

**Note**: It is possible to use a non-HTTPS client URL with Tucana, but Firefox's HTTPS-only mode exceptions don't work properly with Tucana, so if you are using a Firefox-based browser, you will need to globally disable HTTPS-only mode and disable mixed content blocks and redirects in `about:config`. In Chromium-based browsers like Google Chrome, you can use the page icon menu to go into Site Settings and allow &ldquo;Insecure Content&rdquo; to enable logging into a non-HTTPS client API. We are looking for solutions to simplify this in the future.
