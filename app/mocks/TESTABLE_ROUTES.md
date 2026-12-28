# Testable Routes (Mock Mode)

Start the mock server with `pnpm dev:mock`.

## Aktiviteter

Alle aktivitetsscenarioer (`*.mock.ts`) finnes på `/` i mock-modus, gruppert per behandling. ID-ene utledes fra `<behandling>/<aktivitet>/<scenario>`.

## Sammensatte behandlinger og statussider

Legg scenarioer fra én behandling til med + på `/`, sorter dem i listen øverst, velg «Åpne som» og trykk «Åpne valgte». Scenarioene settes sammen til én behandling i rekkefølgen i listen, og `/behandling/<id>` sender videre til riktig side ut fra statusen. URL-en kan også skrives direkte, f.eks. i e2e-tester: `/?scenario=<behandling>/<aktivitet>/<scenario>&scenario=…&til=<mål>`. Rekkefølgen i URL-en blir rekkefølgen i behandlingen.

Listen på forsiden ligger i URL-en som `/?valgt=<nøkkel>&valgt=…&til=<mål>`, så den kan deles. Den lenken fyller bare ut listen; `?scenario=` åpner behandlingen med en gang.

| `til`                | `aldeBehandlingStatus`        | Side                                                    | Krever ferdig vurdering |
| -------------------- | ----------------------------- | ------------------------------------------------------- | ----------------------- |
| `behandling`         | `VENTER_SAKSBEHANDLER`        | Første aktivitet som ikke er ferdig vurdert             | Nei                     |
| `attestering`        | `VENTER_ATTESTERING`          | `attestering`                                           | Ja                      |
| `venter-attestering` | `VENTER_ATTESTERING`          | `attestering`, men brukeren har saksbehandlet (venter)  | Ja                      |
| `returnert`          | `RETURNERT_TIL_SAKSBEHANDLER` | `attestering-returnert-til-saksbehandler`               | Ja                      |
| `fullfort`           | `FULLFORT`                    | `oppsummering` (og `attestert-og-iverksatt`)            | Ja                      |
| `feilende`           | `VENTER_MASKINELL`            | Feilende behandling. «Fortsett» setter den i gang igjen | Nei                     |
| `avbrutt-automatisk` | `AUTOMATISK_TIL_MANUELL`      | `avbrutt-automatisk`                                    | Nei                     |
| `avbrutt-manuelt`    | `AVBRUTT_AV_BRUKER`           | `avbrutt-manuelt`                                       | Nei                     |

Ferdig vurderte aktiviteter blir fullført. Den første av de andre blir under behandling (eller feilet for `feilende`), resten opprettet.

### Gå gjennom en behandling

I sammensatte behandlinger lagrer mock-serveren vurderingene. «Fortsett behandling» fullfører aktiviteten og går videre til neste. Når alle er vurdert, går behandlingen til attestering med det som ble lagt inn. «Attester og iverksett» gjør behandlingen fullført, og «Returner til saksbehandler» returnerer den. Tilstanden ligger i minnet. Hver gang et valg åpnes fra forsiden, blir det en ny behandling med ny behandlingId (8 000 001, 8 000 002, …) og ny tilstand. Enkeltscenarioer (lenkene i tabellen) endres ikke.

## Filene i `app/mocks`

| Fil                        | Innhold                                                                   |
| -------------------------- | ------------------------------------------------------------------------- |
| `aktivitet-mock.ts`        | Typene for `<aktivitet>.mock.ts` og `<behandling>.mock.ts` (navn og type) |
| `scenario.ts`              | Nøkler, utledede ID-er og indeksering av scenarioene                      |
| `mock-behandling.ts`       | Behandlingen PEN returnerer, laget fra scenarioene                        |
| `sammensatt-behandling.ts` | Valgene på forsiden («Åpne som») og behandlingen de gir                   |
| `mock-tilstand.ts`         | Sammensatte behandlinger og det mock-serveren har tatt imot for dem       |
| `server.ts`                | MSW-handlerne for PEN og kodeverk                                         |
| `forside.server.ts`        | Loaderen til forsiden. Visningen ligger i `MockScenarioer.tsx`            |
| `data/kodeverk/`           | Kodeverk. Alt annet lages fra aktivitetsmockene                           |
