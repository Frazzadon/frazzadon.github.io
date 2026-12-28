---
title: Making jumps feel right in Mossbound
date: 2026-11-12
tag: Devlog
---
A player running off a ledge often presses jump a split second too late. The character is already falling, but the player remembers being on solid ground.

One fix is **coyote time**. Remember the last moment the character touched the ground and accept jumps for another tenth of a second. Clear that grace period when the character jumps, or you'll accidentally give them a double jump.
