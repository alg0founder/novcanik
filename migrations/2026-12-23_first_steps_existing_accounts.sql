-- The "Prvi koraci" card is shown while settings.onboarding_completed = false.
-- Nothing ever set that flag before, so every existing account still has false.
-- Mark them all as done; accounts created after this keep the default (false).
-- Run BEFORE the release that contains the card.
UPDATE public.settings
SET onboarding_completed = true
WHERE onboarding_completed = false;
