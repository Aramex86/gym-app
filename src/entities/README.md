# entities — cross-feature data models.
# An entity slice holds types.ts + api.ts + slice.ts (+ index.ts as the public API)
# for data shared by more than one feature. Slices: profile, settings, body-weight (one weight record per day), backup, exercise, workout.
# Entities never import from features (upward) — data flows via props from features.

# FSAA decision rule — shared vs entities vs features:
#   One feature only?        -> features/<feature>/ (even ui/ + config/)
#   Several features, has UI -> features/<feature>/ graduates, state moves to entities/
#   Several features, no UI  -> entities/<slice>/ (types + api + slice)
