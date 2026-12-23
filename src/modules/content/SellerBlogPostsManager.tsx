"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  Bold,
  CheckCircle2,
  Edit3,
  Eye,
  FileText,
  Home,
  Italic,
  LayoutGrid,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Monitor,
  MoreVertical,
  Pencil,
  Plus,
  Quote,
  Search,
  Smartphone,
  Strikethrough,
  Trash2,
  TrendingUp,
  Underline,
  UploadCloud,
  X,
  Calendar,
} from "lucide-react";
import toast from "react-hot-toast";
import { sellerApi, type SellerBlogPost } from "@/modules/seller/seller.api";
import {
  isUnoptimizedPropertyImage,
  resolvePropertyImageUrl,
} from "@/modules/property/property.helpers";
import { getApiErrorMessage, getApiErrorStatus } from "@/helpers";
import { usePermissions } from "@/helpers/usePermissions";
import { useAppSelector } from "@/store/hooks";
import { BlogStatus } from "@/types";

import {
  BLOG_CATEGORIES,
  BLOG_STATUS_BADGES,
  extractBlogList,
  type BlogManagerViewMode,
} from "./blogPost.helpers";

export type { BlogManagerViewMode };

interface SellerBlogPostsManagerProps {
  initialMode?: BlogManagerViewMode;
  onModeChange?: (mode: BlogManagerViewMode) => void;
}

export function SellerBlogPostsManager({
  initialMode = "list",
  onModeChange,
}: SellerBlogPostsManagerProps) {
  const queryClient = useQueryClient();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const workspaceId = useAppSelector((s) => s.workspace.selectedWorkspaceId);
  const { can } = usePermissions();
  const canManageBlogs = can("sellerProfile.update");

  const coverFileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [viewMode, setViewMode] = useState<BlogManagerViewMode>(initialMode);
  const [statusFilter, setStatusFilter] = useState<"ALL" | BlogStatus>(
    initialMode === "drafts" ? BlogStatus.DRAFT : "ALL"
  );
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [layoutView, setLayoutView] = useState<"grid" | "list">("grid");
  const [cardMenuId, setCardMenuId] = useState<string | null>(null);
  const [searchVal, setSearchVal] = useState("");
  const [editingPost, setEditingPost] = useState<SellerBlogPost | null>(null);
  const [selectedDetailPost, setSelectedDetailPost] = useState<SellerBlogPost | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Market Trends");
  const [content, setContent] = useState("");
  const [tagsList, setTagsList] = useState<string[]>([
    "Noida Real Estate",
    "Home buying Guide",
  ]);
  const [addingTag, setAddingTag] = useState(false);
  const [newTagInput, setNewTagInput] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string>("");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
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

  const posts = useMemo(() => postsQuery.data ?? [], [postsQuery.data]);

  const effectiveMode = initialMode !== "list" && viewMode === initialMode ? initialMode : viewMode;

  const setMode = (nextMode: BlogManagerViewMode) => {
    setViewMode(nextMode);
    if (nextMode === "drafts") {
      setStatusFilter(BlogStatus.DRAFT);
    } else if (nextMode === "list") {
      setStatusFilter("ALL");
    }
    onModeChange?.(nextMode);
  };

  const resetEditorState = () => {
    setEditingPost(null);
    setTitle("");
    setCategory("Market Trends");
    setContent("");
    setTagsList(["Noida Real Estate", "Home buying Guide"]);
    setMetaTitle("");
    setMetaDescription("");
    setCoverFile(null);
    setCoverPreviewUrl("");
  };

  const openCreateView = () => {
    resetEditorState();
    setMode("create");
  };

  const openEditView = (post: SellerBlogPost) => {
    setEditingPost(post);
    setTitle(post.title || "");
    setContent(post.content || "");
    setTagsList(post.tags && post.tags.length > 0 ? post.tags : ["Real Estate"]);
    setMetaTitle(post.metaTitle || post.title || "");
    setMetaDescription(post.metaDescription || post.excerpt || "");
    setCoverFile(null);
    const existingCover = post.coverUrl || post.coverImage || post.images?.[0] || "";
    setCoverPreviewUrl(existingCover ? resolvePropertyImageUrl(existingCover, "") : "");
    setMode("edit");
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

  const insertFormatSnippet = (prefix: string, suffix = "") => {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => `${prev}${prev ? "\n" : ""}${prefix}`);
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const selected = content.slice(start, end) || "text";
    const nextVal = `${content.slice(0, start)}${prefix}${selected}${suffix}${content.slice(end)}`;
    setContent(nextVal);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 0);
  };

  const handleSavePost = async (publishOnSave: boolean) => {
    if (!canManageBlogs) {
      toast.error("You do not have permission to manage blog posts.");
      return;
    }
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    if (!trimmedTitle || !trimmedContent) {
      toast.error("Blog Title and Blog Content are required.");
      return;
    }

    const derivedExcerpt =
      metaDescription.trim().slice(0, 140) || trimmedContent.slice(0, 140);

    const payload = {
      title: trimmedTitle,
      content: trimmedContent,
      ...(derivedExcerpt ? { excerpt: derivedExcerpt } : {}),
      ...(tagsList.length > 0 ? { tags: tagsList } : {}),
      ...(metaTitle.trim() ? { metaTitle: metaTitle.trim() } : {}),
      ...(metaDescription.trim() ? { metaDescription: metaDescription.trim() } : {}),
      metaKeywords: category,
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
      toast.success(
        publishOnSave
          ? "Blog published successfully!"
          : editingPost
            ? "Blog updated!"
            : "Blog saved as draft!"
      );
      resetEditorState();
      setMode("list");
    } catch (err) {
      const msg = getApiErrorMessage(err, "Could not save blog post.");
      if (getApiErrorStatus(err) === 403) {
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
      toast.error(getApiErrorMessage(err, "Could not update post status."));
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
      toast.error(getApiErrorMessage(err, "Could not remove post cover."));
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
      toast.error(getApiErrorMessage(err, "Could not archive blog post."));
    } finally {
      setBusyId(null);
    }
  };

  /* -------------------------------------------------------------------------
     1. CREATE / EDIT BLOG WORKSPACE (Figma Screenshot 8 1:1)
     ------------------------------------------------------------------------- */
  if (effectiveMode === "create" || effectiveMode === "edit") {
    const activePostForEdit =
      editingPost ?? (effectiveMode === "edit" ? posts[0] ?? null : null);
    const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
    const charCount = content.length;
    const previewImg =
      coverPreviewUrl || "/images/properties/compound-nbcc-figma.png";

    return (
      <div className="space-y-4 font-jakarta pb-8">
        {/* Header Bar */}
        <div className="bg-white rounded-2xl border border-slate-100 px-6 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-[20px] font-bold text-[#0B132B]">
              {effectiveMode === "edit" ? "Edit Blog" : "Create Blog"}
            </h1>
            <p className="text-[11.5px] text-slate-500 mt-0.5">
              Share market insights, property tips, and real-estate updates to build your brand and attract more buyers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {effectiveMode === "edit" && posts.length > 0 && (
              <select
                value={editingPost?.id || ""}
                onChange={(e) => {
                  const chosen = posts.find((p) => p.id === e.target.value);
                  if (chosen) openEditView(chosen);
                }}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-[12px] font-medium text-[#0B132B] max-w-[210px] focus:outline-none"
              >
                <option value="" disabled>
                  Select blog to edit...
                </option>
                {posts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setMode("list")}
              className="h-9 px-4 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft size={13} />
              <span>Back to Blogs</span>
            </button>
          </div>
        </div>

        {permissionNotice && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
            {permissionNotice}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Column: Rich Editor + Cover + SEO + Tags */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-5">
            {/* Blog Title */}
            <div>
              <label className="block text-[12px] font-bold text-[#0B132B] mb-1.5">
                Blog Title<span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Why Noida is a top choice for homebuyers in 2026"
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-xs text-[#0B132B] placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2]"
              />
              <div className="text-right text-[10px] text-slate-400 mt-1">
                {title.length}/100
              </div>
            </div>

            {/* Blog Content Rich Editor */}
            <div>
              <label className="block text-[12px] font-bold text-[#0B132B] mb-1.5">
                Blog Content<span className="text-rose-500">*</span>
              </label>
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                {/* Formatting Toolbar */}
                <div className="px-3 py-2 border-b border-slate-200 bg-white flex flex-wrap items-center gap-2 text-slate-600">
                  <select
                    onChange={(e) => {
                      if (e.target.value === "H2") insertFormatSnippet("## ");
                      if (e.target.value === "H3") insertFormatSnippet("### ");
                    }}
                    defaultValue="Paragraph"
                    className="h-7 px-2 rounded-md border border-slate-200 text-[11px] bg-white text-[#0B132B] focus:outline-none"
                  >
                    <option value="Paragraph">Paragraph</option>
                    <option value="H2">Heading 2</option>
                    <option value="H3">Heading 3</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => insertFormatSnippet("**", "**")}
                    className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"
                    title="Bold"
                  >
                    <Bold size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatSnippet("*", "*")}
                    className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"
                    title="Italic"
                  >
                    <Italic size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatSnippet("__", "__")}
                    className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"
                    title="Underline"
                  >
                    <Underline size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatSnippet("~~", "~~")}
                    className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"
                    title="Strikethrough"
                  >
                    <Strikethrough size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatSnippet("[", "](https://roofin.in)")}
                    className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"
                    title="Link"
                  >
                    <Link2 size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatSnippet("\n• ")}
                    className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"
                    title="Bullet list"
                  >
                    <List size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatSnippet("\n1. ")}
                    className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"
                    title="Numbered list"
                  >
                    <ListOrdered size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatSnippet("\n> ")}
                    className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"
                    title="Quote"
                  >
                    <Quote size={13} />
                  </button>
                  <span className="h-4 w-[1px] bg-slate-200 mx-0.5" />
                  <AlignLeft size={13} className="text-slate-400" />
                  <AlignCenter size={13} className="text-slate-400" />
                  <AlignRight size={13} className="text-slate-400" />
                </div>

                <textarea
                  ref={textareaRef}
                  rows={8}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write detailed insights about connectivity, residential projects, infrastructure, and why buyers should invest..."
                  className="w-full p-4 text-[12.5px] text-[#0B132B] leading-relaxed placeholder:text-slate-400 focus:outline-none resize-y"
                />

                <div className="px-4 py-2 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-[10.5px] text-slate-400">
                  <span>
                    Words: {wordCount} &nbsp; Character: {charCount}
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                    <CheckCircle2 size={12} />
                    <span>Auto-saved ready</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Cover Image Box + Dropzone */}
            <div className="space-y-2">
              <label className="block text-[12px] font-bold text-[#0B132B]">
                Blog Cover Image<span className="text-rose-500">*</span>
              </label>

              <input
                ref={coverFileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleSelectCoverFile}
                className="hidden"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="relative h-32 rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                  <Image
                    src={previewImg}
                    alt="Blog cover"
                    fill
                    unoptimized={isUnoptimizedPropertyImage(previewImg)}
                    className="object-cover"
                  />
                  <div className="absolute top-2 right-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => coverFileInputRef.current?.click()}
                      className="w-7 h-7 rounded-md bg-white/95 text-[#0B132B] flex items-center justify-center shadow-sm cursor-pointer hover:text-[#1865F2]"
                      title="Change image"
                    >
                      <Pencil size={12} />
                    </button>
                    {coverPreviewUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          if (activePostForEdit && !coverFile) {
                            void handleDeleteCover(activePostForEdit.id);
                          } else {
                            setCoverFile(null);
                            setCoverPreviewUrl("");
                          }
                        }}
                        className="w-7 h-7 rounded-md bg-white/95 text-rose-500 flex items-center justify-center shadow-sm cursor-pointer"
                        title="Remove image"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => coverFileInputRef.current?.click()}
                  className="h-32 rounded-xl border border-dashed border-slate-300 hover:border-[#1865F2] bg-white flex flex-col items-center justify-center text-center px-4 cursor-pointer transition-colors"
                >
                  <UploadCloud size={22} className="text-[#1865F2] mb-1.5" />
                  <span className="text-[12px] font-bold text-[#1865F2]">
                    Upload Image
                  </span>
                  <span className="text-[10.5px] text-slate-400 mt-0.5">
                    Drag &amp; drop or click to upload JPG, PNG OR WEBP (MAX 5 MB)
                  </span>
                </button>
              </div>
            </div>

            {/* SEO Settings */}
            <div className="space-y-3 pt-1 border-t border-slate-100">
              <h3 className="text-[13px] font-bold text-[#0B132B]">SEO Settings</h3>

              <div>
                <label className="block text-[11.5px] font-semibold text-[#0B132B] mb-1">
                  SEO Title<span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="Noida Real Estate 2026 | Top Reasons to Buy a Home in Noida"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-[#0B132B] focus:outline-none focus:border-[#1865F2]"
                />
                <div className="text-right text-[10px] text-slate-400 mt-0.5">
                  {metaTitle.length}/60
                </div>
              </div>

              <div>
                <label className="block text-[11.5px] font-semibold text-[#0B132B] mb-1">
                  SEO Description<span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  maxLength={160}
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Explore why Noida is a top real estate destination in 2026..."
                  className="w-full p-3 rounded-lg border border-slate-200 text-xs text-[#0B132B] focus:outline-none focus:border-[#1865F2] resize-none"
                />
                <div className="text-right text-[10px] text-slate-400 mt-0.5">
                  {metaDescription.length}/160
                </div>
              </div>
            </div>

            {/* Tags (Optional) */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[12px] font-bold text-[#0B132B] mr-1">
                Tags (Optional)
              </span>
              {tagsList.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full bg-[#EAF1FF] text-[#0B132B] text-[11px] font-medium inline-flex items-center gap-1.5"
                >
                  <span>{tag}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setTagsList((prev) => prev.filter((item) => item !== tag))
                    }
                    className="text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    <X size={11} />
                  </button>
                </span>
              ))}

              {addingTag ? (
                <div className="inline-flex items-center gap-1">
                  <input
                    type="text"
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && newTagInput.trim()) {
                        e.preventDefault();
                        setTagsList((prev) =>
                          Array.from(new Set([...prev, newTagInput.trim()]))
                        );
                        setNewTagInput("");
                        setAddingTag(false);
                      }
                    }}
                    placeholder="Tag name"
                    className="h-7 px-2.5 rounded-full border border-[#1865F2] text-[11px] focus:outline-none w-28"
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingTag(true)}
                  className="px-3 py-1 rounded-full border border-dashed border-slate-300 text-[11px] font-medium text-slate-600 hover:border-[#1865F2] hover:text-[#1865F2] cursor-pointer"
                >
                  Add Tag
                </button>
              )}
            </div>
          </div>

          {/* Right Column: Category + Live Preview Card + Publish Actions */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-2">
              <label className="block text-[12px] font-bold text-[#0B132B]">
                Category<span className="text-rose-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-medium text-[#0B132B] bg-white focus:outline-none focus:border-[#1865F2]"
              >
                {BLOG_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-lg bg-[#EAF1FF] text-[#1865F2] text-[11.5px] font-semibold inline-flex items-center gap-1.5">
                  <Eye size={13} />
                  <span>Preview</span>
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setPreviewDevice((prev) => (prev === "desktop" ? "mobile" : "desktop"))
                  }
                  className="h-8 px-3 rounded-lg border border-slate-200 text-[11px] font-medium text-[#0B132B] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {previewDevice === "desktop" ? (
                    <Monitor size={12} />
                  ) : (
                    <Smartphone size={12} />
                  )}
                  <span>{previewDevice === "desktop" ? "Desktop" : "Mobile"}</span>
                </button>
              </div>

              {/* Live Blog Preview Frame */}
              <div
                className={`rounded-xl border border-slate-100 p-3 bg-white space-y-2.5 mx-auto transition-all ${
                  previewDevice === "mobile" ? "max-w-[260px]" : "w-full"
                }`}
              >
                <div className="relative h-32 rounded-lg overflow-hidden bg-slate-100">
                  <Image
                    src={previewImg}
                    alt="Preview"
                    fill
                    unoptimized={isUnoptimizedPropertyImage(previewImg)}
                    className="object-cover"
                  />
                  <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-white/95 text-[9.5px] font-semibold text-[#0B132B] shadow-xs">
                    {category}
                  </span>
                </div>

                <h4 className="text-[14px] font-bold text-[#0B132B] leading-snug">
                  {title.trim() || "Why Noida is a Top Choice for Homebuyers in 2026"}
                </h4>
                <div className="text-[10px] text-slate-400">
                  {new Date().toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-6 whitespace-pre-line">
                  {content.trim() ||
                    "Your formatted blog article preview appears here live as you type in the editor."}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSavePost(true)}
                  className="h-9 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[11.5px] font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving ? "Publishing..." : "Publish Blog"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewDevice((prev) => (prev === "desktop" ? "mobile" : "desktop"))
                  }
                  className="h-9 rounded-lg border border-slate-200 hover:bg-slate-50 text-[#0B132B] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Eye size={13} />
                  <span>Preview</span>
                </button>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSavePost(false)}
                className="w-full h-9 rounded-lg border border-slate-200 hover:bg-slate-50 text-[#0B132B] text-[11.5px] font-semibold cursor-pointer disabled:opacity-60"
              >
                Save As Draft
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------------------------
     2. BLOG DETAILS VIEW (Figma Screenshot bea780a8.jpg 1:1)
     ------------------------------------------------------------------------- */
  if (effectiveMode === "details") {
    const detailPost = selectedDetailPost ?? posts[0] ?? null;
    const detailImg =
      detailPost?.coverUrl || detailPost?.coverImage || detailPost?.images?.[0] || "";
    const detailDate = detailPost?.createdAt
      ? new Date(detailPost.createdAt).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "Recent";
    const popularPosts = posts.filter((p) => p.id !== detailPost?.id).slice(0, 3);

    return (
      <div className="space-y-4 font-jakarta pb-8">
        {/* Header Bar */}
        <div className="bg-white rounded-2xl border border-slate-100 px-6 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-[20px] font-bold text-[#0B132B]">Blogs</h1>
            <p className="text-[11.5px] text-slate-500 mt-0.5">
              Share market insights, property tips, and real-estate updates to build your brand and attract more buyers.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            {detailPost && canManageBlogs && (
              <button
                type="button"
                onClick={() => openEditView(detailPost)}
                className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0B132B] cursor-pointer"
              >
                Edit Blog
              </button>
            )}
            <button
              type="button"
              onClick={() => setMode("list")}
              className="h-9 px-4 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft size={13} />
              <span>Back to Blogs</span>
            </button>
          </div>
        </div>

        {/* Breadcrumb Pill */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-100 text-[11px] font-medium text-slate-500">
          <button
            type="button"
            onClick={() => setMode("list")}
            className="inline-flex items-center gap-1 text-[#0B132B] hover:text-[#1865F2] cursor-pointer"
          >
            <Home size={12} />
            <span>Blogs</span>
          </button>
          <span>&gt;</span>
          <span className="text-slate-500">Single Blog / Blog Details</span>
        </div>

        {!detailPost ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center text-xs text-slate-400">
            No blog posts created yet. Click &ldquo;+ Create New Blog&rdquo; to publish your first article.
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
              <h2 className="text-[22px] sm:text-[24px] font-bold text-[#0B132B] leading-snug">
                {detailPost.title}
              </h2>

              <div className="flex flex-wrap items-center gap-3">
                <span className="px-3 py-1 rounded-full bg-[#EAF1FF] text-[#1865F2] text-[11px] font-semibold inline-flex items-center gap-1.5">
                  <TrendingUp size={12} />
                  <span>{detailPost.metaKeywords || "Market Trends"}</span>
                </span>
                <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                  <Calendar size={12} className="text-slate-400" />
                  <span>{detailDate}</span>
                </span>
                <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                  <Eye size={12} className="text-slate-400" />
                  <span>Published</span>
                </span>
              </div>

              {detailImg && (
                <div className="relative h-64 sm:h-80 rounded-xl overflow-hidden border border-slate-200">
                  <Image
                    src={resolvePropertyImageUrl(detailImg, "/images/properties/compound-nbcc-figma.png")}
                    alt={detailPost.title}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
              )}

              <div className="text-[13.5px] text-[#0B132B] leading-relaxed whitespace-pre-line pt-1">
                {detailPost.content}
              </div>

              {(detailPost.tags ?? []).length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  {(detailPost.tags ?? []).map((t) => (
                    <span
                      key={t}
                      className="px-2.5 py-0.5 rounded-full bg-[#EAF1FF] text-[#1865F2] text-[11px] font-semibold"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {popularPosts.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
                <h3 className="text-[16px] font-bold text-[#0B132B]">Popular Post</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {popularPosts.map((p) => {
                    const pImg = p.coverUrl || p.coverImage || p.images?.[0] || "/images/blogs/blog_banner_invest.png";
                    const pDate = p.createdAt
                      ? new Date(p.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
                      : "Recent";
                    return (
                      <div
                        key={p.id}
                        className="rounded-xl border border-slate-200/80 overflow-hidden bg-white flex flex-col justify-between"
                      >
                        <div
                          onClick={() => setSelectedDetailPost(p)}
                          className="cursor-pointer"
                        >
                          <div className="relative h-32 w-full bg-slate-100">
                            <Image
                              src={resolvePropertyImageUrl(pImg, "/images/blogs/blog_banner_invest.png")}
                              alt={p.title}
                              fill
                              unoptimized
                              className="object-cover"
                            />
                          </div>
                          <div className="p-3.5 space-y-1.5">
                            <h4 className="text-[13px] font-bold text-[#0B132B] line-clamp-2 hover:text-[#1865F2]">
                              {p.title}
                            </h4>
                            <p className="text-[11px] text-slate-500 line-clamp-2">
                              {p.excerpt || p.content}
                            </p>
                          </div>
                        </div>
                        <div className="px-3.5 pb-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[10.5px] text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={11} /> {pDate}
                          </span>
                          {canManageBlogs && (
                            <button
                              type="button"
                              onClick={() => openEditView(p)}
                              className="px-2.5 py-1 rounded-md border border-slate-200 text-[#0B132B] font-semibold inline-flex items-center gap-1 cursor-pointer hover:border-[#1865F2]"
                            >
                              <Edit3 size={10} /> Edit
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  /* -------------------------------------------------------------------------
     3. BLOGS LIST / DRAFTS LIST (Figma Screenshot 72ca91d9.jpg 1:1)
     ------------------------------------------------------------------------- */
  const filteredPosts = posts.filter((post) => {
    const activeStatus = effectiveMode === "drafts" ? BlogStatus.DRAFT : statusFilter;
    const matchesStatus = activeStatus === "ALL" || post.status === activeStatus;
    const matchesCategory =
      categoryFilter === "ALL" ||
      (post.metaKeywords || "").toLowerCase().includes(categoryFilter.toLowerCase()) ||
      (post.tags ?? []).some((t) => t.toLowerCase().includes(categoryFilter.toLowerCase()));
    const q = searchVal.trim().toLowerCase();
    const matchesSearch =
      !q ||
      post.title.toLowerCase().includes(q) ||
      (post.excerpt || "").toLowerCase().includes(q) ||
      (post.tags ?? []).some((t) => t.toLowerCase().includes(q));
    return matchesStatus && matchesCategory && matchesSearch;
  });

  const publishedCount = posts.filter((p) => p.status === BlogStatus.PUBLISHED).length;
  const draftCount = posts.filter((p) => p.status === BlogStatus.DRAFT).length;
  const archivedCount = posts.filter((p) => p.status === BlogStatus.ARCHIVED).length;

  return (
    <div className="space-y-4 font-jakarta pb-8">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-100 px-6 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-bold text-[#0B132B]">
            {effectiveMode === "drafts" ? "Saved Drafts" : "Blogs"}
          </h2>
          <p className="text-[12px] text-slate-500 mt-0.5">
            Create, manage and publish real estate blogs to build your brand and attract more buyers.
          </p>
        </div>

        {canManageBlogs && (
          <button
            type="button"
            onClick={openCreateView}
            className="self-start sm:self-auto h-9 px-4 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-xs"
          >
            <Plus size={14} />
            <span>Create New Blog</span>
          </button>
        )}
      </div>

      {/* 5 Pastel KPI Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="rounded-2xl bg-[#F4F8FF] border border-[#E4EDFF] p-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#DCEAFE] text-[#1865F2] flex items-center justify-center shrink-0">
            <FileText size={18} />
          </span>
          <div>
            <div className="text-[18px] font-extrabold text-[#0B132B] leading-tight">
              {posts.length}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">Total Blogs</div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F0FDF4] border border-[#DCFCE7] p-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </span>
          <div>
            <div className="text-[18px] font-extrabold text-[#0B132B] leading-tight">
              {publishedCount}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">Published</div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFBEB] border border-[#FEF3C7] p-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center shrink-0">
            <Pencil size={18} />
          </span>
          <div>
            <div className="text-[18px] font-extrabold text-[#0B132B] leading-tight">
              {draftCount}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">Drafts</div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F4F8FF] border border-[#E4EDFF] p-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#E0E7FF] text-[#4F46E5] flex items-center justify-center shrink-0">
            <Calendar size={18} />
          </span>
          <div>
            <div className="text-[18px] font-extrabold text-[#0B132B] leading-tight">
              {archivedCount}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">Archived</div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F0FDF4] border border-[#DCFCE7] p-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
            <Eye size={18} />
          </span>
          <div>
            <div className="text-[18px] font-extrabold text-[#0B132B] leading-tight">
              {publishedCount}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">Live Articles</div>
          </div>
        </div>
      </div>

      {permissionNotice && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          {permissionNotice}
        </div>
      )}

      {/* Search, Filters & View Toggle */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            size={14}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            placeholder="Search blogs by title or keyword..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2]"
          />
        </div>

        <select
          value={effectiveMode === "drafts" ? BlogStatus.DRAFT : statusFilter}
          onChange={(e) => {
            setMode("list");
            setStatusFilter(e.target.value as "ALL" | BlogStatus);
          }}
          className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0B132B] focus:outline-none"
        >
          <option value="ALL">Status: ALL</option>
          <option value={BlogStatus.PUBLISHED}>Status: Published</option>
          <option value={BlogStatus.DRAFT}>Status: Draft</option>
          <option value={BlogStatus.ARCHIVED}>Status: Archived</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#0B132B] focus:outline-none"
        >
          <option value="ALL">Category: All</option>
          {BLOG_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              Category: {c}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1 p-1 rounded-xl border border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => setLayoutView("list")}
            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
              layoutView === "list"
                ? "bg-[#EAF1FF] text-[#1865F2]"
                : "text-slate-500 hover:bg-slate-50"
            }`}
            title="List View"
          >
            <List size={15} />
          </button>
          <button
            type="button"
            onClick={() => setLayoutView("grid")}
            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
              layoutView === "grid"
                ? "bg-[#EAF1FF] text-[#1865F2]"
                : "text-slate-500 hover:bg-slate-50"
            }`}
            title="Grid View"
          >
            <LayoutGrid size={15} />
          </button>
        </div>
      </div>

      {/* Cards / List */}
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
              onClick={openCreateView}
              className="mt-1 px-4 py-2 rounded-xl bg-[#EAF2FF] text-[#1865F2] hover:bg-blue-100 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus size={13} />
              <span>Create New Blog</span>
            </button>
          )}
        </div>
      ) : (
        <div
          className={
            layoutView === "grid"
              ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
              : "space-y-3"
          }
        >
          {filteredPosts.map((post) => {
            const badge = BLOG_STATUS_BADGES[post.status] ?? {
              label: post.status,
              style: "bg-slate-100 text-slate-600",
            };
            const rawCover = post.coverUrl || post.coverImage || post.images?.[0] || "";
            const coverSrc = rawCover
              ? resolvePropertyImageUrl(rawCover, "")
              : "/images/blogs/blog_banner_invest.png";
            const isBusy = busyId === post.id;
            const dateLabel = post.createdAt
              ? new Date(post.createdAt).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
              : "Recent";

            return (
              <div
                key={post.id}
                className={`rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-2xs flex relative ${
                  layoutView === "list"
                    ? "flex-col sm:flex-row items-stretch"
                    : "flex-col justify-between"
                }`}
              >
                <div
                  onClick={() => {
                    setSelectedDetailPost(post);
                    setMode("details");
                  }}
                  className={`relative bg-slate-100 cursor-pointer shrink-0 ${
                    layoutView === "list"
                      ? "h-40 sm:h-auto sm:w-56"
                      : "h-44 w-full"
                  }`}
                >
                  <Image
                    src={coverSrc}
                    alt={post.title}
                    fill
                    unoptimized={isUnoptimizedPropertyImage(coverSrc)}
                    sizes="360px"
                    className="object-cover"
                  />
                  <span
                    className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-xs ${badge.style}`}
                  >
                    {badge.label}
                  </span>

                  {canManageBlogs && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCardMenuId((prev) => (prev === post.id ? null : post.id));
                      }}
                      className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-white text-[#0B132B] flex items-center justify-center shadow-sm cursor-pointer"
                    >
                      <MoreVertical size={13} />
                    </button>
                  )}

                  {cardMenuId === post.id && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute right-2.5 top-11 z-20 w-36 bg-white rounded-xl shadow-xl border border-slate-100 py-1 text-[11px]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setCardMenuId(null);
                          setSelectedDetailPost(post);
                          setMode("details");
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-[#F4F8FF] text-[#0B132B] cursor-pointer"
                      >
                        View Details
                      </button>
                      {post.status !== BlogStatus.PUBLISHED && (
                        <button
                          type="button"
                          onClick={() => {
                            setCardMenuId(null);
                            void handleStatusChange(post, BlogStatus.PUBLISHED);
                          }}
                          className="w-full px-3 py-1.5 text-left hover:bg-emerald-50 text-emerald-700 cursor-pointer"
                        >
                          Publish Now
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex-1 flex flex-col justify-between p-4 space-y-3">
                  <div
                    onClick={() => {
                      setSelectedDetailPost(post);
                      setMode("details");
                    }}
                    className="space-y-1.5 cursor-pointer"
                  >
                    <h4 className="text-[14px] font-bold text-[#0B132B] line-clamp-2 leading-snug hover:text-[#1865F2]">
                      {post.title}
                    </h4>
                    <p className="text-[11.5px] text-slate-500 line-clamp-2 leading-relaxed">
                      {post.excerpt || post.content}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={12} />
                        <span>{dateLabel}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Eye size={12} />
                        <span>{post.status === BlogStatus.PUBLISHED ? "Live" : "Draft"}</span>
                      </span>
                    </div>

                    {canManageBlogs && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openEditView(post)}
                          className="h-7 px-2.5 rounded-lg border border-slate-200 hover:border-[#1865F2] text-[#0B132B] text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1"
                        >
                          <Edit3 size={11} />
                          <span>Edit</span>
                        </button>

                        {post.status !== BlogStatus.ARCHIVED && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleArchivePost(post.id)}
                            className="w-7 h-7 rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                            title="Archive post"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
