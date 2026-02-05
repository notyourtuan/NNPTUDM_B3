// API Configuration
const API_URL = 'https://api.escuelajs.co/api/v1/products';

// State management
let allProducts = [];
let filteredProducts = [];
let currentPage = 1;
let itemsPerPage = 10;
let sortConfig = {
    field: null,
    order: 'asc' // 'asc' or 'desc'
};
let currentEditingProduct = null;
let detailModal = null;
let formModal = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    detailModal = new bootstrap.Modal(document.getElementById('detailModal'));
    formModal = new bootstrap.Modal(document.getElementById('formModal'));
    
    loadProducts();
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    // Search
    document.getElementById('searchInput').addEventListener('input', (e) => {
        currentPage = 1;
        filterAndRender();
    });

    // Items per page
    document.getElementById('itemsPerPage').addEventListener('change', (e) => {
        itemsPerPage = parseInt(e.target.value);
        currentPage = 1;
        filterAndRender();
    });

    // Sorting
    document.getElementById('sortTitle').addEventListener('click', () => {
        toggleSort('title');
    });

    document.getElementById('sortPrice').addEventListener('click', () => {
        toggleSort('price');
    });

    // Pagination
    document.getElementById('prevBtn').addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            renderTable();
            updatePagination();
        }
    });

    document.getElementById('nextBtn').addEventListener('click', () => {
        const maxPages = Math.ceil(filteredProducts.length / itemsPerPage);
        if (currentPage < maxPages) {
            currentPage++;
            renderTable();
            updatePagination();
        }
    });

    // Export
    document.getElementById('exportBtn').addEventListener('click', exportToCSV);

    // Create
    document.getElementById('createBtn').addEventListener('click', () => {
        currentEditingProduct = null;
        document.getElementById('formModalTitle').textContent = 'Tạo Sản Phẩm Mới';
        document.getElementById('productForm').reset();
        formModal.show();
    });

    // Form submit
    document.getElementById('submitFormBtn').addEventListener('click', submitForm);
}

// Load products from API
async function loadProducts() {
    const loading = document.getElementById('loadingSpinner');
    loading.style.display = 'block';
    
    try {
        console.log('Fetching from:', API_URL);
        const response = await fetch(API_URL);
        console.log('Response status:', response.status);
        
        if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
        
        const data = await response.json();
        console.log('Data received:', data);
        console.log('Data length:', Array.isArray(data) ? data.length : 'Not an array');
        
        allProducts = Array.isArray(data) ? data : [];
        
        if (allProducts.length === 0) {
            alert('⚠️ API không trả về dữ liệu hoặc dữ liệu rỗng');
        }
        
        filteredProducts = [...allProducts];
        
        filterAndRender();
        loading.style.display = 'none';
    } catch (error) {
        console.error('Error loading products:', error);
        alert('❌ Lỗi tải dữ liệu:\n' + error.message + '\n\nVui lòng kiểm tra Console (F12) để xem chi tiết');
        loading.style.display = 'none';
    }
}

// Filter products based on search
function filterAndRender() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    
    filteredProducts = allProducts.filter(product => 
        product.title.toLowerCase().includes(searchTerm)
    );

    // Apply sorting
    if (sortConfig.field) {
        filteredProducts.sort((a, b) => {
            let aValue = a[sortConfig.field];
            let bValue = b[sortConfig.field];

            // Handle string comparison
            if (typeof aValue === 'string') {
                aValue = aValue.toLowerCase();
                bValue = bValue.toLowerCase();
                return sortConfig.order === 'asc' 
                    ? aValue.localeCompare(bValue)
                    : bValue.localeCompare(aValue);
            }

            // Handle number comparison
            if (sortConfig.order === 'asc') {
                return aValue - bValue;
            } else {
                return bValue - aValue;
            }
        });
    }

    currentPage = 1;
    renderTable();
    updatePagination();
}

// Toggle sort
function toggleSort(field) {
    const titleBtn = document.getElementById('sortTitle');
    const priceBtn = document.getElementById('sortPrice');

    // Remove active state
    titleBtn.classList.remove('active');
    priceBtn.classList.remove('active');

    if (sortConfig.field === field) {
        // Toggle order
        sortConfig.order = sortConfig.order === 'asc' ? 'desc' : 'asc';
    } else {
        // New field
        sortConfig.field = field;
        sortConfig.order = 'asc';
    }

    // Add active state to current sort button
    if (sortConfig.field === 'title') {
        titleBtn.classList.add('active');
        titleBtn.textContent = sortConfig.order === 'asc' ? '↑' : '↓';
    } else if (sortConfig.field === 'price') {
        priceBtn.classList.add('active');
        priceBtn.textContent = sortConfig.order === 'asc' ? '↑' : '↓';
    }

    filterAndRender();
}

// Render table
function renderTable() {
    const tableBody = document.getElementById('tableBody');
    tableBody.innerHTML = '';

    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageProducts = filteredProducts.slice(startIndex, endIndex);

    if (pageProducts.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="text-center py-4"><i class="fas fa-inbox"></i> Không có sản phẩm</td></tr>';
        return;
    }

    pageProducts.forEach(product => {
        const row = document.createElement('tr');
        
        const imageUrl = product.images && product.images.length > 0 
            ? product.images[0] 
            : 'https://via.placeholder.com/50';

        row.innerHTML = `
            <td><strong>#${product.id}</strong></td>
            <td class="description-hover">
                ${product.title}
                <span class="tooltip-text">${product.description || 'Không có mô tả'}</span>
            </td>
            <td><strong>$${product.price.toFixed(2)}</strong></td>
            <td>
                <span class="badge">
                    ${product.category?.name || 'Chưa phân loại'}
                </span>
            </td>
            <td>
                <img src="${imageUrl}" alt="Product" class="product-images" onerror="this.src='https://via.placeholder.com/50'">
            </td>
            <td>
                <button class="btn btn-sm btn-info" onclick="viewDetail(${product.id})">
                    <i class="fas fa-eye"></i> Xem
                </button>
            </td>
        `;
        
        tableBody.appendChild(row);
    });
}

// Update pagination info
function updatePagination() {
    const maxPages = Math.ceil(filteredProducts.length / itemsPerPage);
    document.getElementById('pageInfo').textContent = `Trang ${currentPage} / ${maxPages}`;
    document.getElementById('countInfo').textContent = `Tổng: ${filteredProducts.length} sản phẩm`;

    // Update button states
    document.getElementById('prevBtn').disabled = currentPage === 1;
    document.getElementById('nextBtn').disabled = currentPage === maxPages;
}

// View product details
function viewDetail(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;

    currentEditingProduct = product;
    const imageUrl = product.images && product.images.length > 0 
        ? product.images[0] 
        : 'https://via.placeholder.com/200';

    const categoryName = product.category?.name || 'Chưa phân loại';
    
    const content = `
        <div class="row">
            <div class="col-md-4 text-center mb-3">
                <img src="${imageUrl}" alt="Product" class="img-fluid rounded" style="max-height: 280px; object-fit: cover;" onerror="this.src='https://via.placeholder.com/300'">
            </div>
            <div class="col-md-8">
                <div style="margin-bottom: 25px;">
                    <small style="color: #6b7280; font-weight: 500;">Mã sản phẩm</small>
                    <p style="font-size: 1rem; margin: 5px 0 0 0;"><strong>#${product.id}</strong></p>
                </div>
                
                <div style="margin-bottom: 25px;">
                    <small style="color: #6b7280; font-weight: 500;">Tiêu đề</small>
                    <p style="font-size: 1.15rem; margin: 5px 0 0 0; font-weight: 600; color: #1f2937;">${product.title}</p>
                </div>
                
                <div style="margin-bottom: 25px;">
                    <small style="color: #6b7280; font-weight: 500;">Giá</small>
                    <p style="font-size: 1.3rem; margin: 5px 0 0 0; font-weight: 700; color: #3b82f6;">$${product.price.toFixed(2)}</p>
                </div>
                
                <div style="margin-bottom: 25px;">
                    <small style="color: #6b7280; font-weight: 500;">Danh mục</small>
                    <p style="margin: 5px 0 0 0;"><span class="badge">${categoryName}</span></p>
                </div>
                
                <div>
                    <small style="color: #6b7280; font-weight: 500;">Mô tả</small>
                    <p style="color: #6b7280; line-height: 1.6; margin: 5px 0 0 0; font-size: 0.95rem;">${product.description || 'Không có mô tả'}</p>
                </div>
            </div>
        </div>
    `;

    document.getElementById('detailContent').innerHTML = content;
    
    document.getElementById('editBtn').onclick = () => {
        openEditForm(product);
    };

    detailModal.show();
}

// Open edit form
function openEditForm(product) {
    detailModal.hide();
    
    currentEditingProduct = product;
    document.getElementById('formModalTitle').textContent = 'Chỉnh Sửa Sản Phẩm';
    
    document.getElementById('formTitle').value = product.title;
    document.getElementById('formPrice').value = product.price;
    document.getElementById('formDescription').value = product.description || '';
    document.getElementById('formCategory').value = product.category?.id || '';
    document.getElementById('formImages').value = JSON.stringify(product.images || []);
    
    formModal.show();
}

// Submit form
async function submitForm() {
    const form = document.getElementById('productForm');
    
    if (!form.checkValidity()) {
        form.classList.add('was-validated');
        return;
    }

    const title = document.getElementById('formTitle').value.trim();
    const price = parseFloat(document.getElementById('formPrice').value);
    const description = document.getElementById('formDescription').value.trim();
    const categoryId = parseInt(document.getElementById('formCategory').value);
    const imagesStr = document.getElementById('formImages').value.trim();

    if (!title || !description) {
        alert('❌ Vui lòng điền đầy đủ thông tin!');
        return;
    }

    let images;
    try {
        images = JSON.parse(imagesStr);
        if (!Array.isArray(images)) {
            alert('❌ Ảnh phải là một mảng JSON. Ví dụ: ["url1", "url2"]');
            return;
        }
    } catch (e) {
        alert('❌ Định dạng JSON không hợp lệ: ' + e.message);
        return;
    }

    const submitBtn = document.getElementById('submitFormBtn');
    const originalHTML = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Đang lưu...';

    try {
        const method = currentEditingProduct ? 'PUT' : 'POST';
        const url = currentEditingProduct 
            ? `${API_URL}/${currentEditingProduct.id}`
            : API_URL;

        const payload = {
            title,
            price,
            description,
            categoryId,
            images
        };

        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();

        if (currentEditingProduct) {
            const index = allProducts.findIndex(p => p.id === currentEditingProduct.id);
            if (index !== -1) {
                allProducts[index] = result;
            }
            alert('✅ Cập nhật sản phẩm thành công!');
        } else {
            allProducts.push(result);
            alert('✅ Tạo sản phẩm thành công!');
        }

        formModal.hide();
        form.classList.remove('was-validated');
        filterAndRender();
    } catch (error) {
        console.error('Error:', error);
        alert('❌ Lỗi: ' + error.message);
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalHTML;
    }
}

// Export to CSV
function exportToCSV() {
    if (filteredProducts.length === 0) {
        alert('⚠️ Không có dữ liệu để xuất!');
        return;
    }

    // Get current page data
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const dataToExport = filteredProducts.slice(startIndex, endIndex);

    // Prepare CSV content
    const headers = ['ID', 'Tiêu Đề', 'Giá', 'Danh Mục', 'Mô Tả'];
    const csvContent = [
        headers.join(','),
        ...dataToExport.map(product => {
            const categoryName = product.category?.name || 'N/A';
            const description = (product.description || '').replace(/,/g, ';').replace(/"/g, '""');
            return [
                product.id,
                `"${product.title}"`,
                product.price,
                `"${categoryName}"`,
                `"${description}"`
            ].join(',');
        })
    ].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `products_${new Date().getTime()}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    alert('✅ Xuất CSV thành công!');
}
