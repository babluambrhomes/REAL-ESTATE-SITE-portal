"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  CheckCircle2,
  Edit3,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { sellerApi, type SellerBlogPost } from "@/lib/features/seller/sellerApi";
import {
  isUnoptimizedPropertyImage,
  resolvePropertyImageUrl,
} from "@/lib/features/property/propertyAdapter";
import { usePermissions } from "@/lib/auth/usePermissions";
import { useAppSelector } from "@/store/hooks";
import { BlogStatus } from "@/types";

function extractBlogList(res: unknown): SellerBlogPost[] {
  const payload = (res as { data?: SellerBlogPost[] | { data?: SellerBlogPost[] } })?.data;
  if (Array.isArray(payload)) return payload;
  if (payload && !Array.isArray(payload) && Array.isArray(payload.data)) {
    return payload.data;
  }
  return [];
}

function getBlogApiError(error: unknown, fallback: string): string {
  const apiErr = error as {
    response?: { data?: { message?: string | string[] } };
    message?: string;
  };
  const msg = apiErr?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(", ");
  return msg || apiErr?.message || fallback;
}

const BLOG_STATUS_BADGES: Record<string, { label: string; style: string }> = {
  PUBLISHED: { label: "Published", style: "bg-[#E8F8F0] text-[#00A35C]" },
  DRAFT: { label: "Draft", style: "bg-amber-50 text-amber-700" },
  ARCHIVED: { label: "Archived", style: "bg-slate-100 text-slate-600" },
};

export function SellerBlogPostsManager() {
  const queryClient = useQueryClient();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const workspaceId = useAppSelector((s) => s.workspace.selectedWorkspaceId);
  const { can } = usePermissions();
  const canManageBlogs = can("sellerProfile.update");

  const coverFileInputRef = useRef<HTMLInputElement>(null);

  const [statusFilter, setStatusFilter] = useState<"ALL" | BlogStatus>("ALL");
  const [searchVal, setSearchVal] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<SellerBlogPost | null>(null);

  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [metaKeywords, setMetaKeywords] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [permissionNotice, setPermissionNotice] = useState<string | null>(null);

  const postsQuery = useQuery<SellerBlogPost[]>({
    queryKey: ["seller", "blog-posts", workspaceId ?? "individual"],
    enabled: isAuthenticated && can("sellerProfile.read"),
    queryFn: async () => {
      const res = await sellerApi.listMyBlogPosts({ limit: 50 });
      return extractBlogList(res);
    },
  });

  const posts = postsQuery.data ?? [];

  const filteredPosts = posts.filter((post) => {
    const matchesStatus = statusFilter === "ALL" || post.status === statusFilter;
    const q = searchVal.trim().toLowerCase();
    const matchesSearch =
      !q ||
      post.title.toLowerCase().includes(q) ||
      (post.excerpt || "").toLowerCase().includes(q) ||
      (post.tags ?? []).some((t) => t.toLowerCase().includes(q));
    return matchesStatus && matchesSearch;
  });

  const resetModalState = () => {
    setEditingPost(null);
    setTitle("");
    setExcerpt("");
    setContent("");
    setTagsInput("");
    setMetaTitle("");
    setMetaDescription("");
    setMetaKeywords("");
    setCoverFile(null);
    setCoverPreviewUrl("");
  };

  const openCreateModal = () => {
    resetModalState();
    setModalOpen(true);
  };

  const openEditModal = (post: SellerBlogPost) => {
    setEditingPost(post);
    setTitle(post.title || "");
    setExcerpt(post.excerpt || "");
    setContent(post.content || "");
    setTagsInput((post.tags ?? []).join(", "));
    setMetaTitle(post.metaTitle || "");
    setMetaDescription(post.metaDescription || "");
    setMetaKeywords(post.metaKeywords || "");
    setCoverFile(null);
    const existingCover = post.coverUrl || post.coverImage || post.images?.[0] || "";
    setCoverPreviewUrl(existingCover ? resolvePropertyImageUrl(existingCover, "") : "");
    setModalOpen(true);
  };

  const handleSelectCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (file.type && !allowed.includes(file.type.toLowerCase())) {
      toast.error("Only JPG, PNG, or WEBP cover images are allowed.");
      return;
    }
    setCoverFile(file);
    setCoverPreviewUrl(URL.createObjectURL(file));
  };

  const handleSavePost = async (e: React.FormEvent, publishOnSave = false) => {
    e.preventDefault();
    if (!canManageBlogs) {
      toast.error("You do not have permission to manage blog posts.");
      return;
    }
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    if (!trimmedTitle || !trimmedContent) {
      toast.error("Title and content are required.");
      return;
    }

    const parsedTags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      title: trimmedTitle,
      content: trimmedContent,
      ...(excerpt.trim() ? { excerpt: excerpt.trim() } : {}),
      ...(parsedTags.length > 0 ? { tags: parsedTags } : {}),
      ...(metaTitle.trim() ? { metaTitle: metaTitle.trim() } : {}),
      ...(metaDescription.trim() ? { metaDescription: metaDescription.trim() } : {}),
      ...(metaKeywords.trim() ? { metaKeywords: metaKeywords.trim() } : {}),
    };

    setSaving(true);
    try {
      let postId = editingPost?.id;
      if (editingPost) {
        const res = await sellerApi.updateMyBlogPost(editingPost.id, payload);
        postId = res?.data?.id || editingPost.id;
      } else {
        const res = await sellerApi.createMyBlogPost(payload);
        postId = res?.data?.id;
      }

      if (postId && coverFile) {
        const fd = new FormData();
        fd.append("cover", coverFile);
        await sellerApi.uploadBlogPostCover(postId, fd);
      }

      if (postId && publishOnSave) {
        await sellerApi.changeBlogPostStatus(postId, BlogStatus.PUBLISHED);
      }

      await queryClient.invalidateQueries({ queryKey: ["seller", "blog-posts"] });
      setModalOpen(false);
      resetModalState();
      toast.success(
        publishOnSave
          ? "Blog post saved and published!"
          : editingPost
            ? "Blog post updated!"
            : "Blog post created as draft!"
      );
    } catch (err) {
      const msg = getBlogApiError(err, "Could not save blog post.");
      if ((err as { response?: { status?: number } })?.response?.status === 403) {
        setPermissionNotice(msg);
      }
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (post: SellerBlogPost, status: BlogStatus) => {
    if (!canManageBlogs) return;
    setBusyId(post.id);
    try {
      await sellerApi.changeBlogPostStatus(post.id, status);
      await queryClient.invalidateQueries({ queryKey: ["seller", "blog-posts"] });
      toast.success(`Post marked as ${status.toLowerCase()}`);
    } catch (err) {
      toast.error(getBlogApiError(err, "Could not update post status."));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCover = async (postId: string) => {
    if (!canManageBlogs) return;
    setBusyId(postId);
    try {
      await sellerApi.deleteBlogPostCover(postId);
      setCoverPreviewUrl("");
      setCoverFile(null);
      await queryClient.invalidateQueries({ queryKey: ["seller", "blog-posts"] });
      toast.success("Cover image removed");
    } catch (err) {
      toast.error(getBlogApiError(err, "Could not remove post cover."));
    } finally {
      setBusyId(null);
    }
  };

  const handleArchivePost = async (postId: string) => {
    if (!canManageBlogs) return;
    setBusyId(postId);
    try {
      await sellerApi.archiveMyBlogPost(postId);
      await queryClient.invalidateQueries({ queryKey: ["seller", "blog-posts"] });
      toast.success("Blog post archived");
    } catch (err) {
      toast.error(getBlogApiError(err, "Could not archive blog post."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5 font-jakarta">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-[#0B132B]">
            Seller Blog Posts ({posts.length})
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Publish market guides, neighborhood tips, and buyer advice on your Roofin profile.
          </p>
        </div>

        {canManageBlogs && (
          <button
            type="button"
            onClick={openCreateModal}
            className="self-start sm:self-auto px-4 py-2 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-xs"
          >
            <Plus size={14} />
            <span>Write Blog Post</span>
          </button>
        )}
      </div>

      {permissionNotice && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          {permissionNotice} — Viewing your blog posts works, and publishing/creating requires the matching server role permission or seller verification.
        </div>
      )}

      {/* Filters & Search */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["ALL", BlogStatus.PUBLISHED, BlogStatus.DRAFT, BlogStatus.ARCHIVED] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  statusFilter === st
                    ? "bg-[#EAF2FF] border-[#1865F2] text-[#1865F2]"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {st === "ALL" ? "All" : st.charAt(0) + st.slice(1).toLowerCase()}
              </button>
            )
          )}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            placeholder="Search posts or tags..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2]"
          />
        </div>
      </div>

      {/* List */}
      {postsQuery.isLoading ? (
        <div className="py-12 flex items-center justify-center text-slate-500 gap-2 text-xs">
          <Loader2 size={18} className="animate-spin text-[#1865F2]" />
          <span>Loading blog posts...</span>
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2.5">
          <FileText size={28} className="mx-auto text-slate-300" />
          <h4 className="text-sm font-bold text-[#0B132B]">No blog posts found</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Share local real estate insights and guides to attract organic buyer leads.
          </p>
          {canManageBlogs && (
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-1 px-4 py-2 rounded-xl bg-[#EAF2FF] text-[#1865F2] hover:bg-blue-100 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus size={13} />
              <span>Write First Post</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredPosts.map((post) => {
            const rawCover = post.coverUrl || post.coverImage || post.images?.[0] || "";
            const coverSrc = rawCover ? resolvePropertyImageUrl(rawCover, "") : "";
            const badge = BLOG_STATUS_BADGES[post.status] ?? {
              label: post.status || "Draft",
              style: "bg-slate-100 text-slate-600",
            };

            return (
              <div
                key={post.id}
                className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-40 w-full bg-slate-100 flex items-center justify-center">
                    {coverSrc ? (
                      <Image
                        src={coverSrc}
                        alt={post.title}
                        fill
                        unoptimized={isUnoptimizedPropertyImage(coverSrc)}
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover"
                      />
                    ) : (
                      <ImageIcon size={26} className="text-slate-300" />
                    )}
                    <span
                      className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-xs ${badge.style}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="p-4 space-y-2">
                    <h4 className="text-sm font-bold text-[#0B132B] line-clamp-2">
                      {post.title}
                    </h4>
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {post.excerpt || post.content}
                    </p>
                    {post.tags && post.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {post.tags.slice(0, 4).map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded bg-blue-50 text-[#1865F2] text-[10px] font-semibold"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {canManageBlogs && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {post.status !== BlogStatus.PUBLISHED ? (
                        <button
                          type="button"
                          disabled={busyId === post.id}
                          onClick={() => void handleStatusChange(post, BlogStatus.PUBLISHED)}
                          className="px-3 py-1.5 rounded-lg bg-[#E8F8F0] hover:bg-emerald-100 text-[#00A35C] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 size={12} />
                          <span>Publish</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === post.id}
                          onClick={() => void handleStatusChange(post, BlogStatus.DRAFT)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                        >
                          Move to Draft
                        </button>
                      )}
                      {coverSrc && (
                        <button
                          type="button"
                          disabled={busyId === post.id}
                          onClick={() => void handleDeleteCover(post.id)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-500 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                        >
                          Remove Cover
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === post.id}
                        onClick={() => openEditModal(post)}
                        className="p-2 rounded-lg bg-[#EAF2FF] hover:bg-blue-100 text-[#1865F2] cursor-pointer disabled:opacity-50"
                        title="Edit Post"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === post.id}
                        onClick={() => void handleArchivePost(post.id)}
                        className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer disabled:opacity-50"
                        title="Archive / Delete Post"
                      >
                        {post.status === BlogStatus.ARCHIVED ? (
                          <Trash2 size={14} />
                        ) : (
                          <Archive size={14} />
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0B132B]">
                {editingPost ? "Edit Blog Post" : "Create Blog Post"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={(e) => void handleSavePost(e, false)} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. 5 Tips to Buy Your First Home in Mumbai"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">Excerpt</label>
                <input
                  type="text"
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Short 1-line summary for buyers"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Content <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={5}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write your full article content..."
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] leading-relaxed"
                />
              </div>

              {/* Cover Upload */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Cover Image (JPG, PNG, WEBP)
                </label>
                <div className="flex items-center gap-3">
                  {coverPreviewUrl && (
                    <div className="relative w-24 h-14 rounded-lg overflow-hidden border border-slate-200 bg-slate-50 shrink-0">
                      <Image
                        src={coverPreviewUrl}
                        alt="Cover preview"
                        fill
                        unoptimized={isUnoptimizedPropertyImage(coverPreviewUrl)}
                        sizes="96px"
                        className="object-cover"
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => coverFileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl border border-dashed border-[#93C5FD] bg-[#EFF6FF] hover:bg-blue-100 text-[#1865F2] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload size={13} />
                    <span>{coverPreviewUrl ? "Change Cover" : "Upload Cover"}</span>
                  </button>
                  {editingPost && coverPreviewUrl && !coverFile && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteCover(editingPost.id)}
                      className="px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold cursor-pointer"
                    >
                      Remove Cover
                    </button>
                  )}
                  <input
                    ref={coverFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleSelectCoverFile}
                    className="hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="home-buying, mumbai, tips"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2]"
                />
              </div>

              {/* Optional SEO Metadata */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-3">
                <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  SEO Settings (Optional)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    placeholder="Meta Title"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-[#1865F2]"
                  />
                  <input
                    type="text"
                    value={metaKeywords}
                    onChange={(e) => setMetaKeywords(e.target.value)}
                    placeholder="Meta Keywords"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-[#1865F2]"
                  />
                </div>
                <input
                  type="text"
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Meta Description"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-[#1865F2]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#EAF2FF] hover:bg-blue-100 text-[#1865F2] text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Draft"}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={(e) => void handleSavePost(e, true)}
                  className="px-5 py-2 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Publishing..." : "Save & Publish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
