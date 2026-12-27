
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

// ==============================
// TYPES
// ==============================

type CommunityUser = {
  _id?: string;
  id?: string;
  name?: string;
  role?: string;
};

type CommunityReport = {
  _id: string;
  category: string;
  description: string;
  imageUrl?: string;
  status: string;
  createdAt: string;
  user?: CommunityUser;
  likeCount: number;
  commentCount?: number;
  likedByMe: boolean;
};

type CommunityComment = {
  _id: string;
  text: string;
  createdAt: string;
  user?: CommunityUser;
};

type CommunityPost = {
  _id: string;
  content: string;
  category: string;
  postType: "community" | "announcement";
  photos: {
    url: string;
    publicId?: string;
  }[];
  location?: string;
  author?: CommunityUser;
  likes?: string[];
  likeCount: number;
  likedByMe: boolean;
  isPinned: boolean;
  createdAt: string;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

// ==============================
// CONSTANTS
// ==============================

const reportCategories = [
  "all",
  "pothole",
  "road_damage",
  "streetlight",
  "waste",
  "drainage",
  "water",
  "footpath",
  "other",
];

const statuses = [
  "all",
  "verified",
  "in_progress",
  "resolved",
];

const postCategories = [
  "general",
  "roads",
  "water",
  "electricity",
  "waste",
  "safety",
  "events",
  "public_services",
  "other",
];

const formatLabel = (value: string) =>
  value.replaceAll("_", " ").replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  );

const formatDate = (date: string) =>
  new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

const getStatusColor = (status: string) => {
  switch (status) {
    case "verified":
      return "bg-blue-100 text-blue-700";
    case "in_progress":
      return "bg-amber-100 text-amber-700";
    case "resolved":
      return "bg-green-100 text-green-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
};

// ==============================
// COMPONENT
// ==============================

export default function CommunityFeed() {
  // --------------------------------
  // USER AND AUTHENTICATION
  // --------------------------------

  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    Boolean(localStorage.getItem("geo_token"))
  );

  const currentUser = useMemo(() => {
    try {
      return JSON.parse(
        localStorage.getItem("geo_user") || "{}"
      );
    } catch {
      return {};
    }
  }, []);

  const currentUserId =
    currentUser?.id || currentUser?._id || "";

  const isAdmin = currentUser?.role === "admin";

  // --------------------------------
  // REPORT STATES
  // --------------------------------

  const [reports, setReports] = useState<CommunityReport[]>([]);

  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  // --------------------------------
  // COMMUNITY POST STATES
  // --------------------------------

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postError, setPostError] = useState("");

  // Post composer
  const [postContent, setPostContent] = useState("");
  const [postCategory, setPostCategory] = useState("general");
  const [postLocation, setPostLocation] = useState("");
  const [postType, setPostType] = useState<
    "community" | "announcement"
  >("community");

  const [selectedPhotos, setSelectedPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [creatingPost, setCreatingPost] = useState(false);

  // Post actions
  const [likingPostId, setLikingPostId] = useState<string | null>(null);
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);

  // --------------------------------
  // REPORT COMMENT STATES
  // --------------------------------

  const [commentReportId, setCommentReportId] = useState<string | null>(
    null
  );

  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [commentText, setCommentText] = useState("");

  const [likingReportId, setLikingReportId] = useState<string | null>(null);
  const [postingComment, setPostingComment] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(
    null
  );
  const [commentLoading, setCommentLoading] = useState(false);

  const [actionError, setActionError] = useState("");

  // ==============================
  // AUTH ERROR HANDLER
  // ==============================

  const handleAuthError = useCallback(
    (err: any, fallback: string) => {
      if (err?.response?.status === 401) {
        setIsAuthenticated(false);
        setActionError(
          "Your session has expired. Please sign in again."
        );
        return;
      }

      setActionError(
        err?.response?.data?.message || fallback
      );
    },
    []
  );

  // ==============================
  // FETCH INFRASTRUCTURE REPORTS
  // ==============================

  const fetchReports = useCallback(
    async (page = 1, append = false) => {
      try {
        if (append) {
          setLoadingMore(true);
        } else {
          setLoading(true);
          setError("");
        }

        const response = await api.get("/community", {
          params: {
            page,
            limit: 10,
            search: search.trim(),
            category: category === "all" ? "" : category,
            status: status === "all" ? "" : status,
          },
        });

        const data = response.data;

        const fetchedReports: CommunityReport[] =
          data.reports || [];

        setReports((previous) =>
          append
            ? [...previous, ...fetchedReports]
            : fetchedReports
        );

        setPagination(
          data.pagination || {
            page,
            limit: 10,
            total: fetchedReports.length,
            totalPages: 1,
          }
        );
      } catch (err: any) {
        console.error("Community report error:", err);

        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load community reports. Please try again."
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [search, category, status]
  );

  // ==============================
  // FETCH COMMUNITY POSTS
  // ==============================

  const fetchPosts = useCallback(async () => {
    try {
      setPostsLoading(true);
      setPostError("");

      const response = await api.get("/community/posts", {
        params: {
          limit: 20,
          search: search.trim(),
        },
      });

      setPosts(response.data.posts || []);
    } catch (err: any) {
      console.error("Community posts error:", err);

      setPostError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load community posts."
      );
    } finally {
      setPostsLoading(false);
    }
  }, [search]);

  // ==============================
  // LOAD DATA
  // ==============================

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchReports(1, false);
    }, 350);

    return () => clearTimeout(timer);
  }, [fetchReports]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPosts();
    }, 350);

    return () => clearTimeout(timer);
  }, [fetchPosts]);

  // ==============================
  // PHOTO PREVIEWS
  // ==============================

  useEffect(() => {
    const previews = selectedPhotos.map((file) =>
      URL.createObjectURL(file)
    );

    setPhotoPreviews(previews);

    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [selectedPhotos]);

  // ==============================
  // REFRESH
  // ==============================

  const handleRefresh = () => {
    setActionError("");
    setCommentReportId(null);
    setComments([]);
    setIsAuthenticated(Boolean(localStorage.getItem("geo_token")));

    fetchReports(1, false);
    fetchPosts();
  };

  // ==============================
  // COMMUNITY POST PHOTO SELECTION
  // ==============================

  const handlePhotoSelection = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files || []);

    if (files.length + selectedPhotos.length > 4) {
      setPostError("You can select a maximum of 4 photos.");
      event.target.value = "";
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    const validFiles = files.filter((file) => {
      if (!allowedTypes.includes(file.type)) {
        setPostError(
          "Only JPG, PNG and WEBP images are allowed."
        );
        return false;
      }

      if (file.size > 5 * 1024 * 1024) {
        setPostError(
          `${file.name} exceeds the 5 MB limit.`
        );
        return false;
      }

      return true;
    });

    setSelectedPhotos((previous) => [
      ...previous,
      ...validFiles,
    ]);

    event.target.value = "";
  };

  const removeSelectedPhoto = (index: number) => {
    setSelectedPhotos((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  // ==============================
  // CREATE COMMUNITY POST
  // ==============================

  const createPost = async () => {
    if (!localStorage.getItem("geo_token")) {
      setIsAuthenticated(false);
      setPostError("Please sign in to create a post.");
      return;
    }

    if (!postContent.trim()) {
      setPostError("Please write something before publishing.");
      return;
    }

    if (postContent.trim().length > 2000) {
      setPostError("Post cannot exceed 2000 characters.");
      return;
    }

    if (creatingPost) return;

    try {
      setCreatingPost(true);
      setPostError("");

      let uploadedImages: {
        url: string;
        publicId?: string;
      }[] = [];

      // Upload images to Cloudinary
      if (selectedPhotos.length > 0) {
        const formData = new FormData();

        selectedPhotos.forEach((photo) => {
          formData.append("images", photo);
        });

        const uploadResponse = await api.post(
          "/uploads/community",
          formData
        );

        uploadedImages = uploadResponse.data.images || [];
      }

      // Save post in MongoDB
      const response = await api.post(
        "/community/posts",
        {
          content: postContent.trim(),
          category: postCategory,
          location: postLocation.trim(),
          postType: isAdmin ? postType : "community",
          photos: uploadedImages,
        }
      );

      if (response.data.success) {
        setPostContent("");
        setPostCategory("general");
        setPostLocation("");
        setPostType("community");
        setSelectedPhotos([]);

        await fetchPosts();
      }
    } catch (err: any) {
      console.error("Create post error:", err);

      if (err.response?.status === 401) {
        setIsAuthenticated(false);
        setPostError(
          "Your session has expired. Please sign in again."
        );
      } else {
        const responseError = err.response?.data;
        setPostError(
          responseError?.error
            ? `${responseError.message}: ${responseError.error}`
            : responseError?.message || "Unable to publish your post."
        );
      }
    } finally {
      setCreatingPost(false);
    }
  };

  // ==============================
  // LIKE COMMUNITY POST
  // ==============================

  const handlePostLike = async (postId: string) => {
    if (!localStorage.getItem("geo_token")) {
      setIsAuthenticated(false);
      setActionError("Please sign in to like posts.");
      return;
    }

    if (likingPostId === postId) return;

    try {
      setActionError("");
      setLikingPostId(postId);

      const response = await api.post(
        `/community/posts/${postId}/like`
      );

      setPosts((previous) =>
        previous.map((post) =>
          post._id === postId
            ? {
                ...post,
                likedByMe: response.data.liked,
                likeCount: response.data.likeCount,
              }
            : post
        )
      );
    } catch (err: any) {
      handleAuthError(err, "Unable to update post like.");
    } finally {
      setLikingPostId(null);
    }
  };

  // ==============================
  // DELETE COMMUNITY POST
  // ==============================

  const handleDeletePost = async (postId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this community post?"
    );

    if (!confirmed) return;

    try {
      setDeletingPostId(postId);

      await api.delete(`/community/posts/${postId}`);

      setPosts((previous) =>
        previous.filter((post) => post._id !== postId)
      );
    } catch (err: any) {
      handleAuthError(err, "Unable to delete this post.");
    } finally {
      setDeletingPostId(null);
    }
  };

  // ==============================
  // LIKE INFRASTRUCTURE REPORT
  // ==============================

  const handleLike = async (reportId: string) => {
    if (!isAuthenticated || !localStorage.getItem("geo_token")) {
      setIsAuthenticated(false);
      setActionError("Please sign in to like reports.");
      return;
    }

    if (likingReportId === reportId) return;

    try {
      setActionError("");
      setLikingReportId(reportId);

      const response = await api.post(
        `/community/${reportId}/like`
      );

      const { liked, likeCount } = response.data;

      setReports((previous) =>
        previous.map((report) =>
          report._id === reportId
            ? {
                ...report,
                likedByMe: liked,
                likeCount,
              }
            : report
        )
      );
    } catch (err: any) {
      handleAuthError(err, "Unable to update report like.");
    } finally {
      setLikingReportId(null);
    }
  };

  // ==============================
  // LOAD REPORT COMMENTS
  // ==============================

  const loadComments = async (reportId: string) => {
    if (commentReportId === reportId) {
      setCommentReportId(null);
      setComments([]);
      setCommentText("");
      return;
    }

    try {
      setActionError("");
      setCommentLoading(true);
      setCommentReportId(reportId);
      setComments([]);
      setCommentText("");

      const response = await api.get(
        `/community/${reportId}/comments`
      );

      const fetchedComments: CommunityComment[] =
        response.data.comments || [];

      setComments(fetchedComments);

      if (typeof response.data.count === "number") {
        setReports((previous) =>
          previous.map((report) =>
            report._id === reportId
              ? {
                  ...report,
                  commentCount: response.data.count,
                }
              : report
          )
        );
      }
    } catch (err: any) {
      console.error("Load comments error:", err);

      setActionError(
        err.response?.data?.message ||
          "Unable to load comments."
      );

      setCommentReportId(null);
    } finally {
      setCommentLoading(false);
    }
  };

  // ==============================
  // ADD REPORT COMMENT
  // ==============================

  const submitComment = async (reportId: string) => {
    if (!isAuthenticated || !localStorage.getItem("geo_token")) {
      setIsAuthenticated(false);
      setActionError("Please sign in to post a comment.");
      return;
    }

    const text = commentText.trim();

    if (!text) {
      setActionError("Please enter a comment.");
      return;
    }

    if (text.length > 500) {
      setActionError("Comment cannot exceed 500 characters.");
      return;
    }

    if (postingComment) return;

    try {
      setActionError("");
      setPostingComment(true);

      const response = await api.post(
        `/community/${reportId}/comments`,
        { text }
      );

      const newComment: CommunityComment =
        response.data.comment;

      setComments((previous) => [
        newComment,
        ...previous,
      ]);

      setReports((previous) =>
        previous.map((report) =>
          report._id === reportId
            ? {
                ...report,
                commentCount:
                  typeof response.data.commentCount === "number"
                    ? response.data.commentCount
                    : (report.commentCount || 0) + 1,
              }
            : report
        )
      );

      setCommentText("");
    } catch (err: any) {
      handleAuthError(err, "Unable to post your comment.");
    } finally {
      setPostingComment(false);
    }
  };

  // ==============================
  // DELETE REPORT COMMENT
  // ==============================

  const removeComment = async (
    reportId: string,
    commentId: string
  ) => {
    if (!isAuthenticated || !localStorage.getItem("geo_token")) {
      setIsAuthenticated(false);
      setActionError("Please sign in to delete your comment.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this comment?"
    );

    if (!confirmed) return;

    try {
      setActionError("");
      setDeletingCommentId(commentId);

      const response = await api.delete(
        `/community/${reportId}/comments/${commentId}`
      );

      setComments((previous) =>
        previous.filter(
          (comment) => comment._id !== commentId
        )
      );

      setReports((previous) =>
        previous.map((report) =>
          report._id === reportId
            ? {
                ...report,
                commentCount:
                  typeof response.data.commentCount === "number"
                    ? response.data.commentCount
                    : Math.max(
                        0,
                        (report.commentCount || 0) - 1
                      ),
              }
            : report
        )
      );
    } catch (err: any) {
      handleAuthError(err, "Unable to delete comment.");
    } finally {
      setDeletingCommentId(null);
    }
  };

  // ==============================
  // SHARE REPORT
  // ==============================

  const handleShare = async (report: CommunityReport) => {
    const shareUrl = `${window.location.origin}/community`;

    const shareText = `Community issue: ${report.description}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: "GeoCommunity AI",
          text: shareText,
          url: shareUrl,
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(
          `${shareText}\n${shareUrl}`
        );

        alert("Community report link copied!");
      } else {
        window.prompt(
          "Copy this community report link:",
          shareUrl
        );
      }
    } catch (err: any) {
      if (err.name !== "AbortError") {
        console.error("Share error:", err);
      }
    }
  };

  // ==============================
  // LOAD MORE REPORTS
  // ==============================

  const loadMore = () => {
    if (
      !loadingMore &&
      pagination.page < pagination.totalPages
    ) {
      fetchReports(pagination.page + 1, true);
    }
  };

  // ==============================
  // UI
  // ==============================

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 md:px-8">
      <div className="mx-auto max-w-5xl">

        {/* PAGE HEADER */}

        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Community Hub
            </h1>

            <p className="mt-2 text-sm text-slate-600">
              Stay informed, share updates, and work together
              to improve your community.
            </p>
          </div>

          <button
            onClick={handleRefresh}
            disabled={loading || postsLoading}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-100 disabled:opacity-50"
          >
            ↻ Refresh
          </button>
        </div>

        {/* COMMUNITY STATISTICS */}

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">
              Community Reports
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {pagination.total}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">
              Community Posts Loaded
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {posts.length}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">
              Your Account
            </p>
            <p className="mt-2 truncate text-lg font-bold text-slate-900">
              {currentUser.name || "Community Member"}
            </p>
          </div>
        </div>

        {/* SIGN IN MESSAGE */}

        {!isAuthenticated && (
          <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            Sign in to create posts, like content, and comment on reports.{" "}
            <Link to="/login" className="font-semibold underline">
              Sign in
            </Link>
          </div>
        )}

        {/* ACTION ERROR */}

        {actionError && (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <span>{actionError}</span>

            <button
              onClick={() => setActionError("")}
              className="text-xs font-bold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* ================================= */}
        {/* CREATE COMMUNITY POST */}
        {/* ================================= */}

        <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

          <div className="mb-4">
            <h2 className="text-xl font-bold text-slate-900">
              Share with Your Community
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Share useful information, updates and announcements
              with other residents.
            </p>
          </div>

          {!isAuthenticated ? (
            <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
              Please{" "}
              <Link to="/login" className="font-bold underline">
                sign in
              </Link>{" "}
              to create a post.
            </div>
          ) : (
            <>
              <textarea
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
                placeholder="What's happening in your community?"
                maxLength={2000}
                rows={4}
                disabled={creatingPost}
                className="w-full resize-y rounded-xl border border-slate-200 p-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-50"
              />

              <div className="mt-2 text-right text-xs text-slate-400">
                {postContent.length}/2000 characters
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Category
                  </label>

                  <select
                    value={postCategory}
                    onChange={(e) =>
                      setPostCategory(e.target.value)
                    }
                    disabled={creatingPost}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                  >
                    {postCategories.map((item) => (
                      <option key={item} value={item}>
                        {formatLabel(item)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Location (optional)
                  </label>

                  <input
                    type="text"
                    value={postLocation}
                    onChange={(e) =>
                      setPostLocation(e.target.value)
                    }
                    placeholder="Enter area or street"
                    maxLength={150}
                    disabled={creatingPost}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                  />
                </div>
              </div>

              {isAdmin && (
                <div className="mt-4">
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Post type
                  </label>

                  <select
                    value={postType}
                    onChange={(e) =>
                      setPostType(
                        e.target.value as
                          | "community"
                          | "announcement"
                      )
                    }
                    disabled={creatingPost}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                  >
                    <option value="community">
                      Community post
                    </option>
                    <option value="announcement">
                      Official announcement
                    </option>
                  </select>
                </div>
              )}

              {/* PHOTO UPLOAD */}

              <div className="mt-5">
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Add photos (maximum 4)
                </label>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handlePhotoSelection}
                  disabled={
                    selectedPhotos.length >= 4 ||
                    creatingPost
                  }
                  className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
                />

                <p className="mt-1 text-xs text-slate-400">
                  JPG, PNG or WEBP. Maximum 5 MB per photo.
                </p>
              </div>

              {/* PHOTO PREVIEWS */}

              {photoPreviews.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {photoPreviews.map((preview, index) => (
                    <div
                      key={preview}
                      className="relative overflow-hidden rounded-xl border"
                    >
                      <img
                        src={preview}
                        alt={`Selected photo ${index + 1}`}
                        className="h-32 w-full object-cover"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          removeSelectedPhoto(index)
                        }
                        disabled={creatingPost}
                        className="absolute right-2 top-2 rounded-full bg-black/70 px-2 py-1 text-xs font-bold text-white"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* POST ERROR */}

              {postError && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {postError}
                </div>
              )}

              {/* PUBLISH */}

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={createPost}
                  disabled={
                    creatingPost || !postContent.trim()
                  }
                  className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creatingPost
                    ? "Publishing..."
                    : "Publish Post"}
                </button>
              </div>
            </>
          )}
        </div>

        {/* ================================= */}
        {/* RESIDENT COMMUNITY POSTS */}
        {/* ================================= */}

        <section className="mb-8">

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Community Updates
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Information and announcements shared by residents.
              </p>
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
              {posts.length} posts loaded
            </span>
          </div>

          {postsLoading && (
            <div className="rounded-xl border bg-white p-8 text-center text-slate-500">
              Loading community posts...
            </div>
          )}

          {postError && !postsLoading && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {postError}

              <button
                onClick={fetchPosts}
                className="ml-3 font-bold underline"
              >
                Retry
              </button>
            </div>
          )}

          {!postsLoading &&
            posts.length === 0 &&
            !postError && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <div className="mb-3 text-4xl">🌍</div>

                <h3 className="font-bold text-slate-800">
                  No community posts yet
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  Be the first resident to share an update!
                </p>
              </div>
            )}

          <div className="space-y-5">
            {posts.map((post) => {
              const authorId =
                post.author?._id || post.author?.id || "";

              const isOwner =
                Boolean(currentUserId) &&
                String(authorId) === String(currentUserId);

              const canDelete = isOwner || isAdmin;

              return (
                <article
                  key={post._id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                >
                  <div className="p-5">

                    {/* POST AUTHOR */}

                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-100 text-lg font-bold text-indigo-700">
                          {(post.author?.name || "C")
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div>
                          <p className="font-bold text-slate-900">
                            {post.author?.name ||
                              "Community Member"}
                          </p>

                          <p className="text-xs text-slate-500">
                            {formatDate(post.createdAt)}
                          </p>
                        </div>
                      </div>

                      {canDelete && (
                        <button
                          onClick={() =>
                            handleDeletePost(post._id)
                          }
                          disabled={
                            deletingPostId === post._id
                          }
                          className="text-sm font-semibold text-red-600 hover:text-red-800 disabled:opacity-50"
                        >
                          {deletingPostId === post._id
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      )}
                    </div>

                    {/* POST LABELS */}

                    <div className="mt-4 flex flex-wrap gap-2">
                      {post.postType === "announcement" && (
                        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                          📢 Official Announcement
                        </span>
                      )}

                      {post.isPinned && (
                        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700">
                          📌 Pinned
                        </span>
                      )}

                      <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                        {formatLabel(post.category)}
                      </span>
                    </div>

                    {/* POST CONTENT */}

                    <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                      {post.content}
                    </p>

                    {/* LOCATION */}

                    {post.location && (
                      <p className="mt-3 text-xs text-slate-500">
                        📍 {post.location}
                      </p>
                    )}

                    {/* POST PHOTOS */}

                    {post.photos?.length > 0 && (
                      <div
                        className={`mt-4 grid gap-2 ${
                          post.photos.length === 1
                            ? "grid-cols-1"
                            : "grid-cols-2"
                        }`}
                      >
                        {post.photos.map((photo, index) => (
                          <img
                            key={
                              photo.publicId ||
                              `${post._id}-${index}`
                            }
                            src={photo.url}
                            alt={`Community post photo ${index + 1}`}
                            loading="lazy"
                            className="max-h-80 w-full rounded-xl bg-slate-100 object-cover"
                          />
                        ))}
                      </div>
                    )}

                    {/* POST LIKE */}

                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <button
                        onClick={() =>
                          handlePostLike(post._id)
                        }
                        disabled={
                          !isAuthenticated ||
                          likingPostId === post._id
                        }
                        className={`rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          post.likedByMe
                            ? "bg-blue-100 text-blue-700"
                            : "bg-slate-100 text-slate-700 hover:bg-blue-50"
                        }`}
                      >
                        {post.likedByMe
                          ? "♥ Liked"
                          : "♡ Like"}{" "}
                        ({post.likeCount || 0})
                      </button>
                    </div>

                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* ================================= */}
        {/* REPORT SEARCH AND FILTERS */}
        {/* ================================= */}

        <div className="mb-6 rounded-2xl border bg-white p-5 shadow-sm">

          <div className="mb-4">
            <h2 className="text-xl font-bold text-slate-900">
              Infrastructure Reports
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Follow verified community issues and their progress.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

            <div className="md:col-span-3">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Search Community Reports and Posts
              </label>

              <input
                type="text"
                placeholder="Search by description or post content..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Report Category
              </label>

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
              >
                {reportCategories.map((item) => (
                  <option key={item} value={item}>
                    {formatLabel(item)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Report Status
              </label>

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
              >
                {statuses.map((item) => (
                  <option key={item} value={item}>
                    {formatLabel(item)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={() => {
                  setSearch("");
                  setCategory("all");
                  setStatus("all");
                }}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 font-semibold text-slate-600 hover:bg-slate-100"
              >
                Clear Filters
              </button>
            </div>

          </div>
        </div>

        {/* ================================= */}
        {/* REPORT ACTION ERROR */}
        {/* ================================= */}

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}

            <button
              onClick={() => fetchReports(1, false)}
              className="ml-3 font-bold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* ================================= */}
        {/* REPORT LOADING */}
        {/* ================================= */}

        {loading && (
          <div className="rounded-2xl border bg-white p-12 text-center shadow-sm">
            <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

            <p className="text-slate-600">
              Loading infrastructure reports...
            </p>
          </div>
        )}

        {/* ================================= */}
        {/* EMPTY REPORTS */}
        {/* ================================= */}

        {!loading &&
          !error &&
          reports.length === 0 && (
            <div className="rounded-2xl border bg-white p-12 text-center shadow-sm">
              <div className="mb-3 text-5xl">🌍</div>

              <h2 className="text-xl font-bold text-slate-800">
                No infrastructure reports found
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Try changing your filters or check back later.
              </p>
            </div>
          )}

        {/* ================================= */}
        {/* INFRASTRUCTURE REPORT FEED */}
        {/* ================================= */}

        {!loading && reports.length > 0 && (
          <div className="space-y-6">

            {reports.map((report) => (
              <article
                key={report._id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
              >
                <div className="p-5">

                  {/* REPORT HEADER */}

                  <div className="flex flex-wrap items-start justify-between gap-3">

                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-lg font-bold text-blue-700">
                        {(report.user?.name || "C")
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <div>
                        <p className="font-semibold text-slate-900">
                          {report.user?.name ||
                            "Community Member"}
                        </p>

                        <p className="text-xs text-slate-500">
                          {formatDate(report.createdAt)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-bold ${getStatusColor(
                        report.status
                      )}`}
                    >
                      {formatLabel(report.status)}
                    </span>
                  </div>

                  {/* REPORT CATEGORY */}

                  <div className="mt-5">
                    <span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700">
                      {formatLabel(report.category)}
                    </span>
                  </div>

                  {/* REPORT DESCRIPTION */}

                  <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                    {report.description}
                  </p>

                  {/* REPORT IMAGE */}

                  {report.imageUrl && (
                    <div className="mt-5 overflow-hidden rounded-xl bg-slate-100">
                      <img
                        src={report.imageUrl}
                        alt={`${formatLabel(report.category)} report`}
                        loading="lazy"
                        className="max-h-[420px] w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    </div>
                  )}

                  {/* REPORT ENGAGEMENT */}

                  <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">

                    <button
                      onClick={() => handleLike(report._id)}
                      disabled={
                        !isAuthenticated ||
                        likingReportId === report._id
                      }
                      title={
                        isAuthenticated
                          ? report.likedByMe
                            ? "Unlike this report"
                            : "Like this report"
                          : "Sign in to like this report"
                      }
                      className={`rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                        report.likedByMe
                          ? "bg-blue-100 text-blue-700"
                          : "bg-slate-100 text-slate-700 hover:bg-blue-50"
                      }`}
                    >
                      {report.likedByMe
                        ? "♥ Liked"
                        : "♡ Like"}{" "}
                      ({report.likeCount || 0})
                    </button>

                    <button
                      onClick={() =>
                        loadComments(report._id)
                      }
                      className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                    >
                      💬 Comments ({report.commentCount ?? 0})
                    </button>

                    <button
                      onClick={() => handleShare(report)}
                      className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                    >
                      ↗ Share
                    </button>

                  </div>

                  {/* REPORT COMMENTS */}

                  {commentReportId === report._id && (
                    <div className="mt-5 rounded-xl bg-slate-50 p-4">

                      <h3 className="mb-4 font-bold text-slate-800">
                        Community Comments
                      </h3>

                      {/* ADD COMMENT */}

                      {isAuthenticated ? (
                        <div className="mb-5">
                          <textarea
                            value={commentText}
                            onChange={(e) =>
                              setCommentText(e.target.value)
                            }
                            placeholder="Write your comment..."
                            maxLength={500}
                            rows={3}
                            disabled={postingComment}
                            className="w-full resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-blue-500 disabled:opacity-50"
                          />

                          <div className="mt-2 flex items-center justify-between gap-3">
                            <span className="text-xs text-slate-400">
                              {commentText.length}/500
                            </span>

                            <button
                              onClick={() =>
                                submitComment(report._id)
                              }
                              disabled={
                                postingComment ||
                                !commentText.trim()
                              }
                              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                              {postingComment
                                ? "Posting..."
                                : "Post Comment"}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                          Please{" "}
                          <Link
                            to="/login"
                            className="font-semibold underline"
                          >
                            sign in
                          </Link>{" "}
                          to add a comment.
                        </p>
                      )}

                      {/* COMMENT LOADING */}

                      {commentLoading && (
                        <p className="py-3 text-sm text-slate-500">
                          Loading comments...
                        </p>
                      )}

                      {/* EMPTY COMMENTS */}

                      {!commentLoading &&
                        comments.length === 0 && (
                          <p className="py-3 text-sm text-slate-500">
                            No comments yet. Be the first to comment!
                          </p>
                        )}

                      {/* COMMENT LIST */}

                      {!commentLoading && (
                        <div className="space-y-3">
                          {comments.map((comment) => {
                            const commentUserId =
                              comment.user?._id ||
                              comment.user?.id;

                            const isOwner = Boolean(
                              isAuthenticated &&
                                currentUserId &&
                                commentUserId &&
                                String(commentUserId) ===
                                  String(currentUserId)
                            );

                            return (
                              <div
                                key={comment._id}
                                className="rounded-xl border border-slate-200 bg-white p-3"
                              >
                                <div className="flex items-start justify-between gap-3">

                                  <div>
                                    <p className="text-sm font-bold text-slate-800">
                                      {comment.user?.name ||
                                        "Community Member"}
                                    </p>

                                    <p className="mt-1 text-xs text-slate-400">
                                      {formatDate(comment.createdAt)}
                                    </p>
                                  </div>

                                  {isOwner && (
                                    <button
                                      onClick={() =>
                                        removeComment(
                                          report._id,
                                          comment._id
                                        )
                                      }
                                      disabled={
                                        deletingCommentId ===
                                        comment._id
                                      }
                                      className="text-xs font-semibold text-red-600 hover:text-red-800 disabled:opacity-50"
                                    >
                                      {deletingCommentId ===
                                      comment._id
                                        ? "Deleting..."
                                        : "Delete"}
                                    </button>
                                  )}

                                </div>

                                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                                  {comment.text}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}

                    </div>
                  )}

                </div>
              </article>
            ))}

            {/* LOAD MORE REPORTS */}

            {pagination.page < pagination.totalPages && (
              <div className="py-5 text-center">
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="rounded-xl bg-blue-600 px-7 py-3 font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
                >
                  {loadingMore
                    ? "Loading..."
                    : "Load More Reports"}
                </button>
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  );
}

