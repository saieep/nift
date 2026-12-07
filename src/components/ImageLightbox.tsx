"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  type TouchEvent as ReactTouchEvent,
} from "react";
import {
  Box,
  IconButton,
  Modal,
  Stack,
  Typography,
  alpha,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import RemoveIcon from "@mui/icons-material/Remove";
import { UserAvatar } from "@/components/UserAvatar";
import { brandColors, tokens } from "@/theme";

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const ZOOM_STEP = 0.35;
const SWIPE_CLOSE_PX = 90;
const SWIPE_NAV_PX = 60;

export type LightboxImage = {
  id: string;
  src: string;
  /** Shown while the full image loads (defaults to src). */
  thumbnailSrc?: string;
  alt?: string;
};

export type LightboxAuthor = {
  name: string;
  avatarPath?: string | null;
};

export type LightboxLike = {
  likedByMe: boolean;
  likeCount: number;
  onToggle: () => void;
  disabled?: boolean;
};

export type ImageLightboxProps = {
  open: boolean;
  onClose: () => void;
  images: LightboxImage[];
  index: number;
  onIndexChange?: (index: number) => void;
  author?: LightboxAuthor | null;
  caption?: string;
  like?: LightboxLike | null;
  /** Element that opened the viewer; focus returns here on close. */
  returnFocusRef?: RefObject<HTMLElement | null>;
};

type Point = { x: number; y: number };

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function dist(a: Point, b: Point) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function ImageLightbox({
  open,
  onClose,
  images,
  index,
  onIndexChange,
  author,
  caption,
  like,
  returnFocusRef,
}: ImageLightboxProps) {
  const titleId = useId();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [fullLoaded, setFullLoaded] = useState(false);
  const [dragOffset, setDragOffset] = useState<Point>({ x: 0, y: 0 });

  const pointers = useRef<Map<number, Point>>(new Map());
  const pinchStart = useRef<{ distance: number; scale: number } | null>(null);
  const panStart = useRef<{ point: Point; offset: Point } | null>(null);
  const swipeStart = useRef<Point | null>(null);
  const dragOffsetRef = useRef<Point>({ x: 0, y: 0 });
  const lastTap = useRef<{ t: number; x: number; y: number } | null>(null);
  const ignoreNextDblClick = useRef(false);
  const dragging = useRef(false);
  const moved = useRef(false);
  const pointerDownPoint = useRef<Point | null>(null);

  const safeIndex = images.length
    ? clamp(index, 0, images.length - 1)
    : 0;
  const current = images[safeIndex];
  const hasMultiple = images.length > 1;
  const thumbSrc = current?.thumbnailSrc || current?.src || "";
  const fullSrc = current?.src || "";

  const resetView = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    setDragOffset({ x: 0, y: 0 });
    dragOffsetRef.current = { x: 0, y: 0 };
    pointers.current.clear();
    pinchStart.current = null;
    panStart.current = null;
    swipeStart.current = null;
    dragging.current = false;
    moved.current = false;
  }, []);

  useEffect(() => {
    if (!open) return;
    resetView();
    setFullLoaded(false);
  }, [open, safeIndex, fullSrc, resetView]);

  // Scroll lock: rely solely on MUI Modal (overflow + padding-right for no layout
  // shift). A custom body.overflow lock raced with ModalManager — cleanup could
  // restore the already-locked "hidden" value and leave the scrollbar gone until
  // a hard refresh.
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => closeBtnRef.current?.focus(), 0);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (open) return;
    const el = returnFocusRef?.current;
    if (!el || typeof el.focus !== "function") return;
    const t = window.setTimeout(() => {
      try {
        el.focus({ preventScroll: true });
      } catch {
        el.focus();
      }
    }, 50);
    return () => window.clearTimeout(t);
  }, [open, returnFocusRef]);

  const go = useCallback(
    (next: number) => {
      if (!images.length) return;
      const wrapped = ((next % images.length) + images.length) % images.length;
      onIndexChange?.(wrapped);
      resetView();
    },
    [images.length, onIndexChange, resetView]
  );

  const zoomBy = useCallback((delta: number, origin?: Point) => {
    setScale((prev) => {
      const next = clamp(prev + delta, MIN_SCALE, MAX_SCALE);
      if (next === MIN_SCALE) {
        setOffset({ x: 0, y: 0 });
      } else if (origin && stageRef.current) {
        const rect = stageRef.current.getBoundingClientRect();
        const cx = origin.x - rect.left - rect.width / 2;
        const cy = origin.y - rect.top - rect.height / 2;
        const ratio = next / prev;
        setOffset((o) => ({
          x: cx - (cx - o.x) * ratio,
          y: cy - (cy - o.y) * ratio,
        }));
      }
      return next;
    });
  }, []);

  const toggleZoom = useCallback(
    (origin?: Point) => {
      setScale((prev) => {
        if (prev > 1.05) {
          setOffset({ x: 0, y: 0 });
          return 1;
        }
        const next = 2;
        if (origin && stageRef.current) {
          const rect = stageRef.current.getBoundingClientRect();
          const cx = origin.x - rect.left - rect.width / 2;
          const cy = origin.y - rect.top - rect.height / 2;
          setOffset({ x: -cx * (next - 1), y: -cy * (next - 1) });
        }
        return next;
      });
    },
    []
  );

  const handleClose = useCallback(() => {
    resetView();
    onClose();
  }, [onClose, resetView]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
        return;
      }
      if (e.key === "ArrowLeft" && hasMultiple) {
        e.preventDefault();
        go(safeIndex - 1);
      } else if (e.key === "ArrowRight" && hasMultiple) {
        e.preventDefault();
        go(safeIndex + 1);
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        zoomBy(ZOOM_STEP);
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        zoomBy(-ZOOM_STEP);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, handleClose, go, safeIndex, hasMultiple, zoomBy]);

  const zoomByRef = useRef(zoomBy);
  zoomByRef.current = zoomBy;

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let attached: HTMLDivElement | null = null;
    let onWheelNative: ((e: WheelEvent) => void) | null = null;

    function attach() {
      if (cancelled) return;
      const el = stageRef.current;
      if (!el) {
        requestAnimationFrame(attach);
        return;
      }
      onWheelNative = (e: WheelEvent) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -ZOOM_STEP / 2 : ZOOM_STEP / 2;
        zoomByRef.current(delta, { x: e.clientX, y: e.clientY });
      };
      attached = el;
      el.addEventListener("wheel", onWheelNative, { passive: false });
    }
    attach();
    return () => {
      cancelled = true;
      if (attached && onWheelNative) {
        attached.removeEventListener("wheel", onWheelNative);
      }
    };
  }, [open]);

  function onDoubleClick(e: ReactMouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (ignoreNextDblClick.current) {
      ignoreNextDblClick.current = false;
      return;
    }
    toggleZoom({ x: e.clientX, y: e.clientY });
  }

  function pointHitsImage(x: number, y: number) {
    const img = imageRef.current;
    if (!img) return false;
    const rect = img.getBoundingClientRect();
    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  }

  function onPointerDown(e: ReactPointerEvent) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest?.("button, a, input, textarea, [data-lightbox-chrome]")) {
      return;
    }
    moved.current = false;
    pointerDownPoint.current = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2) {
      const pts = [...pointers.current.values()];
      pinchStart.current = { distance: dist(pts[0], pts[1]), scale };
      panStart.current = null;
      swipeStart.current = null;
      return;
    }

    if (scale > 1.01) {
      panStart.current = {
        point: { x: e.clientX, y: e.clientY },
        offset: { ...offset },
      };
      dragging.current = true;
    } else {
      swipeStart.current = { x: e.clientX, y: e.clientY };
      dragOffsetRef.current = { x: 0, y: 0 };
      setDragOffset({ x: 0, y: 0 });
    }
  }

  function onPointerMove(e: ReactPointerEvent) {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2 && pinchStart.current) {
      moved.current = true;
      const pts = [...pointers.current.values()];
      const d = dist(pts[0], pts[1]);
      const next = clamp(
        (pinchStart.current.scale * d) / pinchStart.current.distance,
        MIN_SCALE,
        MAX_SCALE
      );
      setScale(next);
      if (next <= 1.01) setOffset({ x: 0, y: 0 });
      return;
    }

    if (panStart.current && scale > 1.01) {
      moved.current = true;
      const dx = e.clientX - panStart.current.point.x;
      const dy = e.clientY - panStart.current.point.y;
      setOffset({
        x: panStart.current.offset.x + dx,
        y: panStart.current.offset.y + dy,
      });
      return;
    }

    if (swipeStart.current && scale <= 1.01) {
      const dx = e.clientX - swipeStart.current.x;
      const dy = e.clientY - swipeStart.current.y;
      if (Math.hypot(dx, dy) > 8) moved.current = true;
      const next = { x: dx, y: Math.max(0, dy) };
      dragOffsetRef.current = next;
      setDragOffset(next);
    }
  }

  function endPointer(e: ReactPointerEvent) {
    pointers.current.delete(e.pointerId);

    if (pointers.current.size < 2) {
      pinchStart.current = null;
    }

    if (pointers.current.size === 1 && scale > 1.01) {
      const remaining = [...pointers.current.values()][0];
      panStart.current = {
        point: remaining,
        offset: { ...offset },
      };
      return;
    }

    if (panStart.current && pointers.current.size === 0) {
      panStart.current = null;
      dragging.current = false;
      pointerDownPoint.current = null;
      return;
    }

    if (swipeStart.current && pointers.current.size === 0 && scale <= 1.01) {
      const dx = dragOffsetRef.current.x;
      const dy = dragOffsetRef.current.y;
      const start = pointerDownPoint.current;
      swipeStart.current = null;
      dragOffsetRef.current = { x: 0, y: 0 };
      setDragOffset({ x: 0, y: 0 });
      pointerDownPoint.current = null;

      if (dy > SWIPE_CLOSE_PX && Math.abs(dy) > Math.abs(dx)) {
        handleClose();
        return;
      }
      if (hasMultiple && Math.abs(dx) > SWIPE_NAV_PX && Math.abs(dx) > Math.abs(dy)) {
        go(dx < 0 ? safeIndex + 1 : safeIndex - 1);
        return;
      }

      // Click outside the image (letterbox) closes — use geometry, not event.target,
      // because pointer capture retargets clicks to the stage.
      if (
        !moved.current &&
        e.pointerType === "mouse" &&
        start &&
        !pointHitsImage(start.x, start.y)
      ) {
        handleClose();
      }
    }
  }

  function onTouchEndTap(e: ReactTouchEvent) {
    if (e.changedTouches.length !== 1) return;
    if (moved.current) return;
    const t = e.changedTouches[0];
    const now = Date.now();
    const prev = lastTap.current;
    if (
      prev &&
      now - prev.t < 320 &&
      Math.hypot(t.clientX - prev.x, t.clientY - prev.y) < 28
    ) {
      lastTap.current = null;
      ignoreNextDblClick.current = true;
      toggleZoom({ x: t.clientX, y: t.clientY });
    } else {
      lastTap.current = { t: now, x: t.clientX, y: t.clientY };
    }
  }

  function onStageClick(e: ReactMouseEvent) {
    e.stopPropagation();
  }

  const translateX = offset.x + (scale <= 1.01 ? dragOffset.x : 0);
  const translateY = offset.y + (scale <= 1.01 ? dragOffset.y : 0);
  const swipeFade = scale <= 1.01 ? clamp(1 - dragOffset.y / 220, 0.35, 1) : 1;
  // Drive open via the prop so ModalManager unlocks on close even when parents
  // keep this component mounted; empty images keep open false.
  const modalOpen = Boolean(open && current);

  return (
    <Modal
      open={modalOpen}
      onClose={handleClose}
      aria-labelledby={titleId}
      aria-modal="true"
      disableAutoFocus
      disableEnforceFocus={false}
      disableRestoreFocus
      // Keep MUI scroll lock enabled so padding-right compensates scrollbar width.
      disableScrollLock={false}
      sx={{
        display: "flex",
        alignItems: "stretch",
        justifyContent: "center",
      }}
      slotProps={{
        backdrop: {
          sx: {
            bgcolor: alpha(tokens.surface.base, 0.92),
          },
        },
      }}
    >
      <Box
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        sx={{
          position: "relative",
          outline: "none",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          bgcolor: alpha(tokens.surface.base, 0.96),
          opacity: current ? swipeFade : 1,
          color: tokens.text.primary,
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) handleClose();
        }}
      >
        <Typography id={titleId} component="h2" sx={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
          Image viewer
          {author?.name ? ` — ${author.name}` : ""}
        </Typography>

        {!current ? null : (
          <>

        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
          sx={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            zIndex: 3,
            px: 1,
            py: 1,
            background: `linear-gradient(180deg, ${alpha(tokens.surface.base, 0.85)} 0%, transparent 100%)`,
            pointerEvents: "none",
            "& > *": { pointerEvents: "auto" },
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {author && (
            <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0, flex: 1 }}>
              <UserAvatar name={author.name} avatarPath={author.avatarPath} size={36} />
              <Typography fontWeight={700} noWrap>
                {author.name}
              </Typography>
            </Stack>
          )}
          {!author && <Box sx={{ flex: 1 }} />}
          {hasMultiple && (
            <Typography variant="body2" color="text.secondary" sx={{ px: 1 }}>
              {safeIndex + 1} / {images.length}
            </Typography>
          )}
          <IconButton
            ref={closeBtnRef}
            aria-label="Close image viewer"
            onClick={handleClose}
            sx={{
              color: tokens.text.primary,
              bgcolor: alpha(tokens.surface.elevated, 0.7),
              "&:hover": { bgcolor: alpha(tokens.blue.soft, 0.16) },
            }}
          >
            <CloseIcon />
          </IconButton>
        </Stack>

        <Box
          ref={stageRef}
          onClick={onStageClick}
          onDoubleClick={onDoubleClick}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
          onTouchEnd={onTouchEndTap}
          sx={{
            flex: 1,
            minHeight: 0,
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            touchAction: "none",
            cursor: scale > 1 ? "grab" : "default",
            userSelect: "none",
            overflow: "hidden",
          }}
        >
          {/* Thumbnail / placeholder while full image loads */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbSrc}
            alt=""
            aria-hidden={fullLoaded}
            draggable={false}
            style={{
              position: "absolute",
              maxWidth: "100%",
              maxHeight: "100%",
              width: "auto",
              height: "auto",
              objectFit: "contain",
              transform: `translate(${translateX}px, ${translateY}px) scale(${scale})`,
              transformOrigin: "center center",
              opacity: fullLoaded ? 0 : 1,
              transition: dragging.current ? "none" : "opacity 0.2s ease",
              pointerEvents: "none",
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imageRef}
            src={fullSrc}
            alt={current?.alt || author?.name || "Portfolio image"}
            draggable={false}
            onLoad={() => setFullLoaded(true)}
            style={{
              maxWidth: "100%",
              maxHeight: "100%",
              width: "auto",
              height: "auto",
              objectFit: "contain",
              transform: `translate(${translateX}px, ${translateY}px) scale(${scale})`,
              transformOrigin: "center center",
              opacity: fullLoaded ? 1 : 0,
              transition: dragging.current ? "none" : "opacity 0.2s ease",
              willChange: "transform",
              cursor: scale > 1 ? "grab" : "zoom-in",
            }}
          />

          {hasMultiple && (
            <>
              <IconButton
                data-lightbox-chrome
                aria-label="Previous image"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  go(safeIndex - 1);
                }}
                sx={{
                  position: "absolute",
                  left: { xs: 4, sm: 12 },
                  top: "50%",
                  transform: "translateY(-50%)",
                  zIndex: 2,
                  color: tokens.text.primary,
                  bgcolor: alpha(tokens.surface.elevated, 0.72),
                  display: { xs: "none", sm: "inline-flex" },
                  "&:hover": { bgcolor: alpha(tokens.blue.soft, 0.2) },
                }}
              >
                <ChevronLeftIcon />
              </IconButton>
              <IconButton
                data-lightbox-chrome
                aria-label="Next image"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  go(safeIndex + 1);
                }}
                sx={{
                  position: "absolute",
                  right: { xs: 4, sm: 12 },
                  top: "50%",
                  transform: "translateY(-50%)",
                  zIndex: 2,
                  color: tokens.text.primary,
                  bgcolor: alpha(tokens.surface.elevated, 0.72),
                  display: { xs: "none", sm: "inline-flex" },
                  "&:hover": { bgcolor: alpha(tokens.blue.soft, 0.2) },
                }}
              >
                <ChevronRightIcon />
              </IconButton>
            </>
          )}
        </Box>

        <Stack
          direction="row"
          alignItems="flex-end"
          spacing={1}
          sx={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 3,
            px: 1.5,
            py: 1.5,
            gap: 1,
            background: `linear-gradient(0deg, ${alpha(tokens.surface.base, 0.9)} 0%, transparent 100%)`,
            pointerEvents: "none",
            "& > *": { pointerEvents: "auto" },
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            {caption ? (
              <Typography
                variant="body2"
                sx={{
                  whiteSpace: "pre-wrap",
                  display: "-webkit-box",
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                  mb: like ? 0.75 : 0,
                }}
              >
                {caption}
              </Typography>
            ) : null}
            {like && (
              <Stack direction="row" alignItems="center" spacing={0.5}>
                <IconButton
                  aria-label={like.likedByMe ? "Unlike post" : "Like post"}
                  aria-pressed={like.likedByMe}
                  disabled={like.disabled}
                  onClick={like.onToggle}
                  size="small"
                  sx={{
                    color: like.likedByMe ? brandColors.purple : tokens.text.secondary,
                    minWidth: 40,
                    minHeight: 40,
                  }}
                >
                  {like.likedByMe ? (
                    <FavoriteIcon fontSize="small" />
                  ) : (
                    <FavoriteBorderIcon fontSize="small" />
                  )}
                </IconButton>
                <Typography variant="body2" color="text.secondary">
                  {like.likeCount}
                </Typography>
              </Stack>
            )}
          </Box>

          <Stack
            direction="row"
            spacing={0.5}
            sx={{ display: { xs: "none", sm: "flex" } }}
          >
            <IconButton
              aria-label="Zoom out"
              onClick={() => zoomBy(-ZOOM_STEP)}
              disabled={scale <= MIN_SCALE}
              sx={{
                color: tokens.text.primary,
                bgcolor: alpha(tokens.surface.elevated, 0.7),
              }}
            >
              <RemoveIcon fontSize="small" />
            </IconButton>
            <IconButton
              aria-label="Zoom in"
              onClick={() => zoomBy(ZOOM_STEP)}
              disabled={scale >= MAX_SCALE}
              sx={{
                color: tokens.text.primary,
                bgcolor: alpha(tokens.surface.elevated, 0.7),
              }}
            >
              <AddIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Stack>
          </>
        )}
      </Box>
    </Modal>
  );
}

/** Keyboard-activatable image trigger for galleries. */
export function lightboxTriggerProps(opts: {
  onOpen: (el: HTMLElement) => void;
  label: string;
}) {
  return {
    role: "button" as const,
    tabIndex: 0,
    "aria-label": opts.label,
    onClick: (e: ReactMouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      opts.onOpen(e.currentTarget as HTMLElement);
    },
    onKeyDown: (e: ReactKeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        opts.onOpen(e.currentTarget as HTMLElement);
      }
    },
  };
}
