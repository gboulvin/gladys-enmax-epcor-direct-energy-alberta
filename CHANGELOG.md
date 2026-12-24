# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-17

### Added

- First version of the ENMAX integration, created from the Gladys JavaScript template.
- AESO pool price reading, a price device (pool, floating offer, RoLR, cheaper option) and the half-hourly `spot-ab` price calendar.
- Energy contract templates for a floating offer (pool + margin) and the RoLR flat rate.
- Scene triggers `price_spike` and `rolr_crossover`, scene action `refresh_prices`, dashboard widget `price_status`.
- Documentation and manifest texts in English, French, German and Spanish; cover image.

### Changed

- Checked the SDK: `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

### Removed

- The template's demonstration devices, weather provider and example scenes/widgets.

[Unreleased]: https://github.com/gboulvin/gladys-enmax-epcor-direct-energy-alberta/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-enmax-epcor-direct-energy-alberta/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-enmax-epcor-direct-energy-alberta/releases/tag/v1.1.0
