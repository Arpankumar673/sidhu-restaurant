// Advanced filtering, sorting, pagination middleware
const advancedResults = (model, populate) => async (req, res, next) => {
    let query;
    const reqQuery = { ...req.query };

    // Fields to exclude from filtering
    const removeFields = ['select', 'sort', 'page', 'limit', 'search'];
    removeFields.forEach(param => delete reqQuery[param]);

    // Create query string for comparison operators: gt, gte, lt, lte, in
    let queryStr = JSON.stringify(reqQuery);
    queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, match => `$${match}`);

    query = model.find(JSON.parse(queryStr));

    // Text search
    if (req.query.search) {
        query = model.find({ $text: { $search: req.query.search } }, { score: { $meta: 'textScore' } })
            .sort({ score: { $meta: 'textScore' } });
    }

    // Select specific fields
    if (req.query.select) {
        const fields = req.query.select.split(',').join(' ');
        query = query.select(fields);
    }

    // Sort
    if (req.query.sort) {
        const sortBy = req.query.sort.split(',').join(' ');
        query = query.sort(sortBy);
    } else {
        query = query.sort('-createdAt');
    }

    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const total = await model.countDocuments(JSON.parse(queryStr));

    query = query.skip(startIndex).limit(limit);

    // Populate
    if (populate) {
        query = query.populate(populate);
    }

    const results = await query;

    // Pagination result
    const pagination = { total, page, limit, pages: Math.ceil(total / limit) };
    if (endIndex < total) pagination.next = { page: page + 1, limit };
    if (startIndex > 0) pagination.prev = { page: page - 1, limit };

    res.advancedResults = { success: true, count: results.length, pagination, data: results };
    next();
};

module.exports = advancedResults;
