# Flock in Balance · ฝูงไก่ในสมดุล

A 3D population and quantitative genetics game in English and Thai for 710 114 Animal Genetics (Faculty of Animal Sciences and Agricultural Technology, Silpakorn University).

Play it at https://pawatmwit.github.io/flock-in-balance/

- Part 1: ten Hardy-Weinberg missions with a flock carrying the blue plumage gene (drift, selection, gene flow, mutation, non-random mating, inbreeding and Ne), plus a free lab.
- Part 2: five quantitative genetics missions with a Leung Hang Khao flock (heritability, the breeder's equation, selection over generations, genomic selection), plus a Selection lab (with heavy and light lines), the Breeder's challenge (ten generations, class code), five lecture shows that play by themselves, and optional "Go deeper" parts after each mission.

## Links from the lab worksheets

- `?m=<mission id>` opens one mission, for example `?m=hawk` or `?m=qbreeder`.
- `?open=list`, `?open=lab` or `?open=qlab` opens the mission list, the free lab or the Selection lab. `?open=qlab&trait=eggs` opens the Selection lab on egg number.
- `?open=game&code=KHAO` opens the Breeder's challenge on a class code, so everyone starts with the same flock.
- `?open=show&show=bell`, `tenth`, `lines`, `dna` or `roosters` opens a lecture show.
- `?lang=en` or `?lang=th` sets the language.

Progress is saved in the browser under the key `flock-in-balance`. The worksheets at https://pawatmwit.github.io/animal-genetics-labs/ are on the same site, so they read each mission's answers and run results from there.

Code: three.js (MIT, see `vendor/LICENSE.txt`). Music by Pawat Seritrakul; sound credits in `audio/CREDITS.txt`.
