# JPL DE421 runtime asset

`de421.bsp` is bundled so Western calculations and tests do not download an
ephemeris at request time. The file was taken from the Skyfield upstream test
asset at commit `a1e6e300be58dba98a11e63d8ed9c075ed44e655`.

- SHA-256: `a20a7139da04cbc462454634918e9a9ca69127044e2cc9d4f9c16e238d2deedc`
- Coverage used by DooDuang P0: birth dates from 1900 through the current date
- Runtime role: planetary ephemeris data only

Skyfield is MIT-licensed. JPL-produced ephemeris data is treated as a US
government work/data product; downstream deployment should retain this note
and re-check policy if the distribution model changes.
