# Public UI assets

`hruc-logo.svg` is the full-colour HRUC logo, including the symbol and outlined
lettering. It matches the PNG supplied for the portal logo and has a transparent
background. All artwork consists of vector paths; no PNG is embedded.

Source: [HRUC careers website logo](https://jobs.hruc.ac.uk/org/images/logo.svg).
The SVG retains the original artwork and removes editor metadata and the external
DTD declaration. It is served as `/hruc-logo.svg` by Vite and included in UI builds.

`hruc-symbol.svg` contains the same logo's original symbol paths, cropped without
the wordmark. The shared `HrucBrand.tsx` component displays this asset on the login
page and in the sidebars, alongside the existing HRUC text and product label.
