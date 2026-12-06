-- Auto-decline mentor/buddy links that violate tier rules.
-- Tier = ceil(semester/2) for semester 1–8: ((semester + 1) / 2) in SQLite integer math.
-- MENTOR: target must be strictly higher tier than requester; requester cannot be tier 4.
-- BUDDY: target must be same or lower tier than requester.
-- One ACCEPTED mentor per mentee: keep oldest, decline extras.

-- Invalid MENTOR where either semester is outside 1–8, requester is tier 4, or target tier <= requester tier
UPDATE "MentorRequest"
SET "status" = 'DECLINED'
WHERE "kind" = 'MENTOR'
  AND "status" IN ('PENDING', 'ACCEPTED')
  AND "id" IN (
    SELECT mr."id"
    FROM "MentorRequest" mr
    INNER JOIN "User" f ON f."id" = mr."fromUserId"
    INNER JOIN "User" t ON t."id" = mr."toUserId"
    WHERE mr."kind" = 'MENTOR'
      AND mr."status" IN ('PENDING', 'ACCEPTED')
      AND (
        f."semester" < 1 OR f."semester" > 8
        OR t."semester" < 1 OR t."semester" > 8
        OR ((f."semester" + 1) / 2) = 4
        OR ((t."semester" + 1) / 2) <= ((f."semester" + 1) / 2)
      )
  );

-- Decline BUDDY where either semester is outside 1–8, or target is a higher tier (senior)
UPDATE "MentorRequest"
SET "status" = 'DECLINED'
WHERE "kind" = 'BUDDY'
  AND "status" IN ('PENDING', 'ACCEPTED')
  AND "id" IN (
    SELECT mr."id"
    FROM "MentorRequest" mr
    INNER JOIN "User" f ON f."id" = mr."fromUserId"
    INNER JOIN "User" t ON t."id" = mr."toUserId"
    WHERE mr."kind" = 'BUDDY'
      AND mr."status" IN ('PENDING', 'ACCEPTED')
      AND (
        f."semester" < 1 OR f."semester" > 8
        OR t."semester" < 1 OR t."semester" > 8
        OR ((t."semester" + 1) / 2) > ((f."semester" + 1) / 2)
      )
  );

-- One ACCEPTED mentor per mentee: decline newer duplicates (keep oldest by createdAt, then id)
UPDATE "MentorRequest"
SET "status" = 'DECLINED'
WHERE "kind" = 'MENTOR'
  AND "status" = 'ACCEPTED'
  AND "id" IN (
    SELECT mr."id"
    FROM "MentorRequest" mr
    WHERE mr."kind" = 'MENTOR'
      AND mr."status" = 'ACCEPTED'
      AND EXISTS (
        SELECT 1
        FROM "MentorRequest" older
        WHERE older."kind" = 'MENTOR'
          AND older."status" = 'ACCEPTED'
          AND older."fromUserId" = mr."fromUserId"
          AND (
            older."createdAt" < mr."createdAt"
            OR (older."createdAt" = mr."createdAt" AND older."id" < mr."id")
          )
      )
  );

-- Decline PENDING MENTOR requests when mentee already has an ACCEPTED mentor
UPDATE "MentorRequest"
SET "status" = 'DECLINED'
WHERE "kind" = 'MENTOR'
  AND "status" = 'PENDING'
  AND "id" IN (
    SELECT mr."id"
    FROM "MentorRequest" mr
    WHERE mr."kind" = 'MENTOR'
      AND mr."status" = 'PENDING'
      AND EXISTS (
        SELECT 1
        FROM "MentorRequest" acc
        WHERE acc."kind" = 'MENTOR'
          AND acc."status" = 'ACCEPTED'
          AND acc."fromUserId" = mr."fromUserId"
      )
  );
