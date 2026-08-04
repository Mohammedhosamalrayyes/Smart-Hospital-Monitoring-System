# Simulation Management Guide

Phase 8 creates synthetic university-project monitoring sessions only. The browser timer requests a bounded tick; trusted Functions validate the session, generate deterministic values, reuse vital recording and alert evaluation, and persist all state. No Function holds a long-running timer, and no browser writes Firestore directly.

Active Admin and Nurse users start, tick, and stop sessions. Doctors can read sessions only. Sessions are immutable configuration records with server-controlled lifecycle and deterministic `sessionId_tick` reading IDs for idempotent retries.
