# Changelog

## [1.1.1](https://github.com/matt-riley/pi-browser/compare/pi-browser-v1.1.0...pi-browser-v1.1.1) (2026-12-25)


### Bug Fixes

* **security:** override semver to 7.8.6 for GHSA-rfgr-cjwv-66j6 ([#25](https://github.com/matt-riley/pi-browser/issues/25)) ([d1617e8](https://github.com/matt-riley/pi-browser/commit/d1617e82171e47ebdc32b327ed65f8c510895202))

## [1.1.0](https://github.com/matt-riley/pi-browser/compare/pi-browser-v1.0.0...pi-browser-v1.1.0) (2026-12-21)


### Features

* let Pi open tabs on approved sites ([7bfd00d](https://github.com/matt-riley/pi-browser/commit/7bfd00d4350eb20e4cd52f475bfa9d55313df470))
* report honest follow_link effects ([#17](https://github.com/matt-riley/pi-browser/issues/17)) ([a7a7617](https://github.com/matt-riley/pi-browser/commit/a7a7617b0bed8bb28dec5e9abd01a058716c2f9d))


### Bug Fixes

* address Pi Browser tab approval and lifecycle review ([512544e](https://github.com/matt-riley/pi-browser/commit/512544e58e39b7eec0b9a1c895a9275eab45e578))
* **deps:** bump minimatch to 11.0.8 (CVE-2026-140008, CVE-2026-140007) ([#19](https://github.com/matt-riley/pi-browser/issues/19)) ([e6b116f](https://github.com/matt-riley/pi-browser/commit/e6b116fbc593ee2f43b64644673c905267b3e601))
* **deps:** bump ws to 8.23.1 and override cross-spawn to 7.1.2 ([#20](https://github.com/matt-riley/pi-browser/issues/20)) ([308daf7](https://github.com/matt-riley/pi-browser/commit/308daf74b1e407a20a376a308a3f1a0512fc918f))
* keep site approval independent of Pi reconnects ([eb39a74](https://github.com/matt-riley/pi-browser/commit/eb39a74c3f61ce3f32b82fa6427526208774e4bc))
* support DOM snapshots on approved HTTP pages ([926dc0f](https://github.com/matt-riley/pi-browser/commit/926dc0f7b0b4a048985f63a3602f7ac01d869060))

## [1.0.0](https://github.com/matt-riley/pi-browser/compare/pi-browser-v0.1.0...pi-browser-v1.0.0) (2026-11-19)


### ⚠ BREAKING CHANGES

* the popup's Allowed sites section, site policies, browser_open and autonomous clicks are gone.

### Features

* **chrome:** add secure browser companion extension ([9d5e051](https://github.com/matt-riley/pi-browser/commit/9d5e05124449716f8861db730051f88f1546de72))
* **core:** add Pi browser bridge and tools ([b7d979b](https://github.com/matt-riley/pi-browser/commit/b7d979b86fde73330cf9ea2ddcd6cbb9937cadfd))
* remove the allowed-sites list; Pi uses only tabs you share ([#10](https://github.com/matt-riley/pi-browser/issues/10)) ([b02d116](https://github.com/matt-riley/pi-browser/commit/b02d1169c995ca9f90096b2df87403d9d76e4c0c))


### Bug Fixes

* **deps:** update weekly minor and pin updates ([#5](https://github.com/matt-riley/pi-browser/issues/5)) ([b7e5d7b](https://github.com/matt-riley/pi-browser/commit/b7e5d7bba40a2fc425ac6bbc10cea5b694319218))
* let several Pi sessions use the browser at once ([#9](https://github.com/matt-riley/pi-browser/issues/9)) ([9650d40](https://github.com/matt-riley/pi-browser/commit/9650d40eb8ed22d777882c1a138c3571d8e81dfb))
* refuse /browser reset while other sessions are connected ([#11](https://github.com/matt-riley/pi-browser/issues/11)) ([f141d40](https://github.com/matt-riley/pi-browser/commit/f141d409fad557b89d9f6a903189d0293acd59e4))
