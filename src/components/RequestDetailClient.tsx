"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  Paper,
  Rating,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { StatusChip } from "@/components/StatusChip";
import { REQUEST_TYPE_LABELS, ROLE_LABELS } from "@/lib/roles";
import { requirementLabel } from "@/lib/gender";
import type {
  ApplicationStatus,
  RequestStatus,
  RequestType,
  Role,
} from "@prisma/client";

type AppRow = {
  id: string;
  note: string;
  status: ApplicationStatus;
  applicant: {
    id: string;
    firstName: string;
    lastName: string;
    department: string;
  };
};

type ReviewRow = {
  id: string;
  stars: number;
  text: string;
  fromUser: { id: string; firstName: string; lastName: string };
  toUser: { id: string; firstName: string; lastName: string };
};

type Props = {
  currentUserId: string;
  conversationId?: string;
  request: {
    id: string;
    title: string;
    type: RequestType;
    status: RequestStatus;
    requirements: Record<string, unknown>;
    owner: {
      id: string;
      firstName: string;
      lastName: string;
      department: string;
      roles: { role: Role }[];
    };
    applications: AppRow[];
    reviews: ReviewRow[];
  };
  canReviewUsers: { id: string; firstName: string; lastName: string }[];
};

export function RequestDetailClient({
  currentUserId,
  conversationId,
  request,
  canReviewUsers,
}: Props) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [reviewTo, setReviewTo] = useState(canReviewUsers[0]?.id || "");
  const [stars, setStars] = useState<number | null>(5);
  const [reviewText, setReviewText] = useState("");
  const isOwner = request.owner.id === currentUserId;
  const myApp = request.applications.find((a) => a.applicant.id === currentUserId);

  async function apply() {
    setError("");
    const res = await fetch(`/api/requests/${request.id}/apply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Apply failed");
      return;
    }
    router.push(`/chat/${data.conversation.id}`);
    router.refresh();
  }

  async function decide(appId: string, action: "accept" | "reject") {
    setError("");
    const res = await fetch(`/api/applications/${appId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Update failed");
      return;
    }
    router.refresh();
  }

  async function setStatus(action: "complete" | "cancel" | "in_progress") {
    setError("");
    const res = await fetch(`/api/requests/${request.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Status update failed");
      return;
    }
    if (action === "cancel") {
      router.push("/board");
    }
    router.refresh();
  }

  async function submitReview() {
    setError("");
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requestId: request.id,
        toUserId: reviewTo,
        stars,
        text: reviewText,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Review failed");
      return;
    }
    setReviewText("");
    router.refresh();
  }

  return (
    <Stack spacing={3}>
      {error && <Alert severity="error">{error}</Alert>}

      <Paper sx={{ p: 3 }}>
        <Stack direction="row" spacing={1} mb={1} flexWrap="wrap">
          <Chip size="small" label={REQUEST_TYPE_LABELS[request.type]} />
          <StatusChip status={request.status} />
        </Stack>
        <Typography variant="h4" mb={1}>
          {request.title}
        </Typography>
        <Typography color="text.secondary" mb={2}>
          Owner:{" "}
          <Link href={`/profile/${request.owner.id}`}>
            {request.owner.firstName} {request.owner.lastName}
          </Link>{" "}
          · {request.owner.department}
        </Typography>
        <Typography variant="subtitle2" gutterBottom>
          Requirements
        </Typography>
        <Stack spacing={0.5} mb={2}>
          {Object.entries(request.requirements).map(([k, v]) => (
            <Typography key={k} variant="body2">
              <strong>{requirementLabel(k)}:</strong>{" "}
              {Array.isArray(v) ? v.join(", ") : String(v)}
            </Typography>
          ))}
        </Stack>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          {request.owner.roles.map((r) => (
            <Chip key={r.role} size="small" variant="outlined" label={ROLE_LABELS[r.role]} />
          ))}
        </Stack>

        {isOwner && request.status !== "COMPLETED" && request.status !== "CANCELLED" && (
          <Stack direction="row" spacing={1} mt={3} flexWrap="wrap">
            <Button variant="contained" onClick={() => setStatus("complete")}>
              Mark completed
            </Button>
            <Button color="inherit" onClick={() => setStatus("cancel")}>
              Cancel request
            </Button>
          </Stack>
        )}
      </Paper>

      {!isOwner && !myApp && request.status !== "COMPLETED" && request.status !== "CANCELLED" && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" mb={1}>
            Apply
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Portfolio with at least one upload is required. Chat opens immediately on apply.
          </Typography>
          <TextField
            label="Short note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            fullWidth
            multiline
            minRows={2}
            sx={{ mb: 2 }}
          />
          <Button variant="contained" onClick={apply}>
            Apply & open chat
          </Button>
        </Paper>
      )}

      {myApp && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6">Your application: {myApp.status.toLowerCase()}</Typography>
          {conversationId && (
            <Button component={Link} href={`/chat/${conversationId}`} sx={{ mt: 1 }}>
              Open chat
            </Button>
          )}
        </Paper>
      )}

      {isOwner && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" mb={2}>
            Applications
          </Typography>
          <Stack spacing={2} divider={<Divider flexItem />}>
            {request.applications.length === 0 && (
              <Typography color="text.secondary">No applications yet.</Typography>
            )}
            {request.applications.map((app) => (
              <Box key={app.id}>
                <Typography fontWeight={600}>
                  <Link href={`/profile/${app.applicant.id}`}>
                    {app.applicant.firstName} {app.applicant.lastName}
                  </Link>{" "}
                  · {app.status.toLowerCase()}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {app.note || "No note"}
                </Typography>
                {app.status === "PENDING" && (
                  <Stack direction="row" spacing={1} mt={1}>
                    <Button size="small" variant="contained" onClick={() => decide(app.id, "accept")}>
                      Accept
                    </Button>
                    <Button size="small" onClick={() => decide(app.id, "reject")}>
                      Reject
                    </Button>
                  </Stack>
                )}
              </Box>
            ))}
          </Stack>
        </Paper>
      )}

      {request.status === "COMPLETED" && canReviewUsers.length > 0 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" mb={2}>
            Leave a review
          </Typography>
          <Stack spacing={2}>
            <TextField
              select
              label="Reviewing"
              value={reviewTo}
              onChange={(e) => setReviewTo(e.target.value)}
              SelectProps={{ native: true }}
            >
              {canReviewUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.firstName} {u.lastName}
                </option>
              ))}
            </TextField>
            <Rating value={stars} onChange={(_, v) => setStars(v)} />
            <TextField
              label="Review text"
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              multiline
              minRows={2}
            />
            <Button variant="contained" onClick={submitReview} disabled={!stars || !reviewText}>
              Submit review
            </Button>
          </Stack>
        </Paper>
      )}

      {request.reviews.length > 0 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" mb={2}>
            Reviews
          </Typography>
          <Stack spacing={2}>
            {request.reviews.map((r) => (
              <Box key={r.id}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography fontWeight={600}>
                    {r.fromUser.firstName} → {r.toUser.firstName}
                  </Typography>
                  <Rating value={r.stars} readOnly size="small" />
                </Stack>
                <Typography variant="body2">{r.text}</Typography>
              </Box>
            ))}
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
