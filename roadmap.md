# Tuktuki Sawari migration

- [x] Fix the reported preview build errors: restore missing ZIP utilities and correct document/navigation types.
- [x] Inspect the uploaded ZIP without running its scripts; exclude environment secrets.
- [ ] Reuse the ZIP's existing Sawari interface, images, and passenger flows.
- [ ] Keep the existing external database and user accounts; do not provision an internal backend.
- [ ] Remove driver and administrator screens from this standalone Sawari app.
- [ ] Verify the preview, build, and relevant tests.
- [ ] Complete database, map, GitHub, and Vercel setup after the required user connections are available.
- [ ] Improve rider trip map with smooth vehicle-specific tracking and driver-follow zoom.
- [ ] Implement nearest-driver sequential dispatch (10 km, 2-minute timeout, immediate reject handoff) in the existing external database and driver app after access is available.
- [ ] Add background ride notifications for on-duty drivers after driver-app access and push-provider setup are available.