const router = require('express').Router();
const c = require('../controllers/incidentController');
const validateId = require('../middleware/validateId');

router.get('/', c.list);
router.get('/stats', c.stats); // must be before '/:id'
router.post('/', c.create);
router.get('/:id', validateId, c.getOne);
router.put('/:id', validateId, c.update);
router.delete('/:id', validateId, c.remove);

module.exports = router;
