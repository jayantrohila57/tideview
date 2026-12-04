# Security

Report vulnerabilities to the repository maintainer via [GitHub Security Advisories](https://github.com/jayantrohila57/tideview/security/advisories/new) or a private issue if you prefer.

## npm publishing

- **Trusted publishing (OIDC)** is the preferred stable/canary path — see [docs/standards/RELEASING.md](./docs/standards/RELEASING.md).
- **Never** commit npm tokens. CI uses short-lived `NPM_TOKEN` only in protected environments.
- Only **`tideview`** is approved for public npm publication.

## Secrets in artifacts

Release automation validates packed tarballs for development-only files and workspace protocol leaks before publish.
