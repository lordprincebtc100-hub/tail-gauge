# Response Time Checker security

Report issues privately using GitHub Security Advisories under Security → Report a vulnerability when enabled. If disabled, request a private reporting channel in an issue without technical details. Include version, browser, minimal synthetic reproduction, resource usage and expected impact in the private report. Do not send production logs.

Only the latest main revision receives fixes during initial development. Maintainers should enable private reporting before release, reproduce in isolation, prepare a regression test and publish an advisory with the fixed revision.

Serve over HTTPS from a trusted origin without third-party scripts. Apply frame-ancestors 'none' as an HTTP CSP header. Local processing does not protect against compromised extensions or shared devices. Downloads persist until removed. Limit input bytes before invoking command-line examples. Never expose the examples directly as network services.
