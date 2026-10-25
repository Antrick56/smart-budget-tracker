import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import CategoryForm from '../components/CategoryForm';
import BackButton from '../components/BackButton';
import {
  HiOutlinePlus,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineTag,
  HiOutlineX,
  HiOutlineExclamationCircle,
  HiOutlineRefresh,
} from 'react-icons/hi';
import toast from 'react-hot-toast';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('all'); // all, income, expense

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [deletingCategory, setDeletingCategory] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/categories');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setCategories(res.data.data);
      } else {
        setCategories([]);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load categories';
      setError(msg);
      toast.error(msg, { id: 'categories-fetch-error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get('/categories');
        if (isMounted) {
          if (res.data?.success && Array.isArray(res.data.data)) {
            setCategories(res.data.data);
          } else {
            setCategories([]);
          }
        }
      } catch (err) {
        if (isMounted) {
          const msg = err.response?.data?.message || 'Failed to load categories';
          setError(msg);
          toast.error(msg, { id: 'categories-fetch-error' });
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleEdit = (cat) => {
    setEditingCategory(cat);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (cat) => {
    setDeletingCategory(cat);
  };

  const confirmDelete = async () => {
    if (!deletingCategory) return;
    setIsDeleting(true);
    try {
      await api.delete(`/categories/${deletingCategory.id}`);
      toast.success('Category deleted');
      setDeletingCategory(null);
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete category');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredCategories = categories.filter((c) => {
    if (activeTab === 'income') return c.type === 'income';
    if (activeTab === 'expense') return c.type === 'expense';
    return true;
  });

  const incomeCount = categories.filter((c) => c.type === 'income').length;
  const expenseCount = categories.filter((c) => c.type === 'expense').length;

  return (
    <div className="space-y-6">
      {/* Back Navigation */}
      <div className="flex items-center">
        <BackButton fallback="/dashboard" />
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC] tracking-tight">Categories</h1>
          <p className="text-sm text-[#A1A1AA] mt-0.5">
            Organize and classify your income streams and expense categories
          </p>
        </div>
        <div>
          <button
            onClick={() => {
              setEditingCategory(null);
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-90 text-white rounded-xl text-sm font-semibold shadow-sm transition-all active:scale-[0.98]"
          >
            <HiOutlinePlus size={18} />
            Add Category
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#2A2038] pb-3">
        <button
          onClick={() => setActiveTab('all')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
            activeTab === 'all'
              ? 'bg-[#2A1747] text-[#F8FAFC] border border-[#8B5CF6]/40 shadow-sm'
              : 'text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1B1429]'
          }`}
        >
          <span>All Categories</span>
          <span
            className={`text-xs px-2 py-0.5 rounded-full font-bold flex items-center justify-center min-w-[24px] ${
              activeTab === 'all' ? 'bg-[#8B5CF6]/30 text-[#A855F7]' : 'bg-[#0D0915] text-[#71717A]'
            }`}
          >
            {loading && categories.length === 0 ? (
              <span className="w-3 h-2.5 bg-current opacity-40 rounded animate-pulse" />
            ) : (
              categories.length
            )}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('expense')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
            activeTab === 'expense'
              ? 'bg-[#FB7185]/20 text-[#FB7185] border border-[#FB7185]/40 shadow-sm'
              : 'text-[#A1A1AA] hover:text-[#FB7185] hover:bg-[#FB7185]/10'
          }`}
        >
          <span>Expenses</span>
          <span
            className={`text-xs px-2 py-0.5 rounded-full font-bold flex items-center justify-center min-w-[24px] ${
              activeTab === 'expense' ? 'bg-[#FB7185]/30 text-[#FB7185]' : 'bg-[#0D0915] text-[#71717A]'
            }`}
          >
            {loading && categories.length === 0 ? (
              <span className="w-3 h-2.5 bg-current opacity-40 rounded animate-pulse" />
            ) : (
              expenseCount
            )}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('income')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
            activeTab === 'income'
              ? 'bg-[#34D399]/20 text-[#34D399] border border-[#34D399]/40 shadow-sm'
              : 'text-[#A1A1AA] hover:text-[#34D399] hover:bg-[#34D399]/10'
          }`}
        >
          <span>Income Streams</span>
          <span
            className={`text-xs px-2 py-0.5 rounded-full font-bold flex items-center justify-center min-w-[24px] ${
              activeTab === 'income' ? 'bg-[#34D399]/30 text-[#34D399]' : 'bg-[#0D0915] text-[#71717A]'
            }`}
          >
            {loading && categories.length === 0 ? (
              <span className="w-3 h-2.5 bg-current opacity-40 rounded animate-pulse" />
            ) : (
              incomeCount
            )}
          </span>
        </button>
      </div>

      {/* Categories Content: Loading -> Error -> Empty -> Success */}
      {loading ? (
        /* Professional Skeleton Loading Grid */
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-[#71717A] px-1">
            <span className="inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#8B5CF6] animate-ping" />
              Loading categories...
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="bg-[#14101F] rounded-2xl p-4.5 border border-[#2A2038] animate-pulse flex items-center justify-between"
              >
                <div className="flex items-center gap-3.5 w-full">
                  <div className="w-11 h-11 rounded-xl bg-[#2A2038]/60 flex-shrink-0" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 bg-[#2A2038]/80 rounded-md w-2/3" />
                    <div className="flex gap-2">
                      <div className="h-3.5 bg-[#2A2038]/50 rounded-full w-14" />
                      <div className="h-3.5 bg-[#2A2038]/50 rounded-full w-12" />
                    </div>
                  </div>
                </div>
                <div className="flex gap-1">
                  <div className="w-7 h-7 rounded-lg bg-[#2A2038]/40" />
                  <div className="w-7 h-7 rounded-lg bg-[#2A2038]/40" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : error ? (
        /* Professional Error State */
        <div className="bg-[#14101F] rounded-2xl p-12 text-center border border-[#FB7185]/30">
          <div className="w-14 h-14 rounded-2xl bg-[#FB7185]/10 border border-[#FB7185]/20 flex items-center justify-center mx-auto mb-4 text-[#FB7185]">
            <HiOutlineExclamationCircle size={28} />
          </div>
          <h3 className="text-base font-semibold text-[#F8FAFC]">Failed to Load Categories</h3>
          <p className="text-xs text-[#A1A1AA] mt-1.5 max-w-sm mx-auto">
            {error}
          </p>
          <button
            onClick={() => fetchCategories()}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-[#2A1747] hover:bg-[#3B1F63] text-[#A855F7] border border-[#8B5CF6]/40 rounded-xl text-xs font-semibold transition-all shadow-sm active:scale-[0.98]"
          >
            <HiOutlineRefresh size={16} />
            Retry Connection
          </button>
        </div>
      ) : filteredCategories.length === 0 ? (
        /* Professional Empty State */
        <div className="bg-[#14101F] rounded-2xl p-16 text-center border border-[#2A2038]">
          <div className="w-14 h-14 rounded-2xl bg-[#0D0915] border border-[#2A2038] flex items-center justify-center mx-auto mb-4 text-[#71717A]">
            <HiOutlineTag size={28} />
          </div>
          <p className="text-base font-semibold text-[#F8FAFC]">
            {categories.length === 0
              ? 'No categories found'
              : `No ${activeTab === 'income' ? 'income stream' : 'expense'} categories found`}
          </p>
          <p className="text-xs text-[#71717A] mt-1 max-w-sm mx-auto">
            {categories.length === 0
              ? 'You haven\'t added any categories yet. Click "Add Category" above to configure your classification.'
              : `You don't have any categories under the ${activeTab} filter. Switch tabs or click "Add Category" to add one.`}
          </p>
          <button
            onClick={() => {
              setEditingCategory(null);
              setIsModalOpen(true);
            }}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-90 text-white rounded-xl text-xs font-semibold transition-all shadow-sm active:scale-[0.98]"
          >
            <HiOutlinePlus size={16} />
            Add Category
          </button>
        </div>
      ) : (
        /* Success Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCategories.map((cat) => (
            <div
              key={cat.id}
              className="bg-[#14101F] rounded-2xl p-4.5 border border-[#2A2038] hover:border-[#8B5CF6]/50 hover:bg-[#1B1429] transition-all duration-200 flex items-center justify-between group shadow-sm"
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm tracking-wider shadow-sm transition-transform group-hover:scale-105 ${
                    cat.type === 'income'
                      ? 'bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30'
                      : 'bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/30'
                  }`}
                >
                  {cat.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#F8FAFC] tracking-tight">{cat.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider ${
                        cat.type === 'income'
                          ? 'bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/20'
                          : 'bg-[#FB7185]/10 text-[#FB7185] border border-[#FB7185]/20'
                      }`}
                    >
                      {cat.type}
                    </span>
                    {cat.user_id ? (
                      <span className="text-[10px] font-medium bg-[#2A1747] text-[#A855F7] border border-[#8B5CF6]/30 px-2 py-0.5 rounded-full">
                        Custom
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium bg-[#0D0915] text-[#71717A] border border-[#2A2038] px-2 py-0.5 rounded-full">
                        System
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleEdit(cat)}
                  className="p-2 text-[#71717A] hover:text-[#A855F7] hover:bg-[#2A1747]/50 rounded-xl transition-all"
                  title="Edit Category"
                  aria-label={`Edit ${cat.name}`}
                >
                  <HiOutlinePencil size={17} />
                </button>
                {cat.user_id && (
                  <button
                    onClick={() => handleDeleteClick(cat)}
                    className="p-2 text-[#71717A] hover:text-[#FB7185] hover:bg-[#FB7185]/10 rounded-xl transition-all"
                    title="Delete Category"
                    aria-label={`Delete ${cat.name}`}
                  >
                    <HiOutlineTrash size={17} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal for Add / Edit Category */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#08060D]/80 flex items-center justify-center p-4 backdrop-blur-md animate-fadeIn">
          <div className="bg-[#14101F] rounded-3xl max-w-md w-full p-6 shadow-2xl relative border border-[#2A2038] animate-modal-scale">
            <div className="flex justify-between items-center mb-5 pb-3.5 border-b border-[#2A2038]">
              <div>
                <h2 className="text-lg font-bold text-[#F8FAFC] tracking-tight">
                  {editingCategory ? 'Edit Category' : 'Create New Category'}
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  {editingCategory ? 'Update category title and classification' : 'Add a new category to group your finances'}
                </p>
              </div>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setEditingCategory(null);
                }}
                className="text-[#71717A] hover:text-[#F8FAFC] p-1.5 rounded-xl hover:bg-[#1B1429] transition-all"
                aria-label="Close modal"
              >
                <HiOutlineX size={18} />
              </button>
            </div>

            <CategoryForm
              key={editingCategory ? `edit-${editingCategory.id}` : 'create'}
              editData={editingCategory}
              onSaved={() => {
                setIsModalOpen(false);
                setEditingCategory(null);
                fetchCategories();
              }}
              onCancel={() => {
                setIsModalOpen(false);
                setEditingCategory(null);
              }}
            />
          </div>
        </div>
      )}

      {/* Confirmation Modal for Delete Category */}
      {deletingCategory && (
        <div className="fixed inset-0 z-50 bg-[#08060D]/80 flex items-center justify-center p-4 backdrop-blur-md animate-fadeIn">
          <div className="bg-[#14101F] rounded-3xl max-w-sm w-full p-6 shadow-2xl relative border border-[#2A2038] animate-modal-scale text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#FB7185]/15 border border-[#FB7185]/30 flex items-center justify-center mx-auto mb-3.5 text-[#FB7185]">
              <HiOutlineTrash size={24} />
            </div>
            <h3 className="text-base font-bold text-[#F8FAFC]">Delete Category</h3>
            <p className="text-xs text-[#A1A1AA] mt-1.5 leading-relaxed">
              Are you sure you want to delete <span className="font-semibold text-[#F8FAFC]">"{deletingCategory.name}"</span>? Any transactions linked to it may be affected.
            </p>
            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingCategory(null)}
                className="px-4 py-2 text-xs font-semibold text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-[#1B1429] rounded-xl transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={confirmDelete}
                className="px-4.5 py-2 bg-[#FB7185] hover:bg-[#F43F5E] text-white rounded-xl text-xs font-semibold transition-all shadow-sm active:scale-[0.98] disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
