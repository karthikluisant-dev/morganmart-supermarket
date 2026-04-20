-- =====================================================================
-- Morgan Smart Mart — Update Product Images (unique per product)
-- =====================================================================
-- Target table:  Products
--   Columns used: Id, Name, ImageUrl, UpdatedAt
-- Safe to re-run.
--
-- Strategy:
--   1) Keyword -> Unsplash URL mapping (longest keyword wins).
--   2) Fallback pool for anything still unmatched, cycled by Id.
--   3) Append unique cache-buster so no two rows share the same URL.
-- =====================================================================

USE MorganSmartMartDb;
GO

SET NOCOUNT ON;

-- ---------------------------------------------------------------------
-- 1) Keyword -> image mapping
-- ---------------------------------------------------------------------
IF OBJECT_ID('tempdb..#ImgMap') IS NOT NULL DROP TABLE #ImgMap;
CREATE TABLE #ImgMap (Keyword NVARCHAR(100) PRIMARY KEY, ImageUrl NVARCHAR(500));

INSERT INTO #ImgMap (Keyword, ImageUrl) VALUES
-- ---------- FRUITS ----------
(N'Apple',        N'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=600'),
(N'Banana',       N'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600'),
(N'Orange',       N'https://images.unsplash.com/photo-1547514701-42782101795e?w=600'),
(N'Lemon',        N'https://images.unsplash.com/photo-1587496679742-bad432fba5bf?w=600'),
(N'Grape',        N'https://images.unsplash.com/photo-1537640538966-79f369143f8f?w=600'),
(N'Strawberr',    N'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=600'),
(N'Watermelon',   N'https://images.unsplash.com/photo-1563114773-84221bd62daa?w=600'),
(N'Melon',        N'https://images.unsplash.com/photo-1571771683120-0c3d7a0bd85a?w=600'),
(N'Peach',        N'https://images.unsplash.com/photo-1595124776902-5a1ef94f27b9?w=600'),
(N'Pear',         N'https://images.unsplash.com/photo-1514756331096-242fdeb70d4a?w=600'),
(N'Cherr',        N'https://images.unsplash.com/photo-1528821128474-27f963b062bf?w=600'),
(N'Fig',          N'https://images.unsplash.com/photo-1601379327928-bedfaf9da6d0?w=600'),
(N'Pomegranate',  N'https://images.unsplash.com/photo-1615485925600-97237c4fc1ec?w=600'),
(N'Kiwi',         N'https://images.unsplash.com/photo-1585059895524-72359e06133a?w=600'),
(N'Pineapple',    N'https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=600'),
(N'Mango',        N'https://images.unsplash.com/photo-1605027990121-cbae9e0642db?w=600'),
(N'Avocado',      N'https://images.unsplash.com/photo-1601039641847-7857b994d704?w=600'),
(N'Apricot',      N'https://images.unsplash.com/photo-1602842784411-82cff8f3afdd?w=600'),
(N'Plum',         N'https://images.unsplash.com/photo-1596363505729-4190a9506133?w=600'),
(N'Raspberr',     N'https://images.unsplash.com/photo-1577069861033-55d04cec4ef5?w=600'),
(N'Blueberr',     N'https://images.unsplash.com/photo-1498557850523-fd3d118b962e?w=600'),
(N'Blackberr',    N'https://images.unsplash.com/photo-1597474561103-0a7f82e2fcec?w=600'),
(N'Date',         N'https://images.unsplash.com/photo-1609241889574-74080b6c7b4a?w=600'),
(N'Mandarin',     N'https://images.unsplash.com/photo-1582979512210-99b6a53386f9?w=600'),
(N'Grapefruit',   N'https://images.unsplash.com/photo-1610398587834-fa3c92d01b54?w=600'),
(N'Coconut',      N'https://images.unsplash.com/photo-1581375074612-d1fd0e661aeb?w=600'),

-- ---------- VEGETABLES ----------
(N'Tomato',       N'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=600'),
(N'Cucumber',     N'https://images.unsplash.com/photo-1604977042946-1eecc30f269a?w=600'),
(N'Potato',       N'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=600'),
(N'Onion',        N'https://images.unsplash.com/photo-1508747703725-719777637510?w=600'),
(N'Garlic',       N'https://images.unsplash.com/photo-1540148426945-6cf22a6b2383?w=600'),
(N'Carrot',       N'https://images.unsplash.com/photo-1447175008436-054170c2e979?w=600'),
(N'Pepper',       N'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=600'),
(N'Chili',        N'https://images.unsplash.com/photo-1591340388001-976ad308af86?w=600'),
(N'Eggplant',     N'https://images.unsplash.com/photo-1659261200810-28298a2bbe96?w=600'),
(N'Aubergine',    N'https://images.unsplash.com/photo-1659261200810-28298a2bbe96?w=600'),
(N'Zucchini',     N'https://images.unsplash.com/photo-1596276020587-8044fe049813?w=600'),
(N'Courgette',    N'https://images.unsplash.com/photo-1596276020587-8044fe049813?w=600'),
(N'Lettuce',      N'https://images.unsplash.com/photo-1622205313162-be1d5712a43f?w=600'),
(N'Spinach',      N'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=600'),
(N'Cabbage',      N'https://images.unsplash.com/photo-1551889237-0ab7c3c2e26a?w=600'),
(N'Broccoli',     N'https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?w=600'),
(N'Cauliflower',  N'https://images.unsplash.com/photo-1568584711271-6c929fb49b60?w=600'),
(N'Celery',       N'https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?w=600'),
(N'Leek',         N'https://images.unsplash.com/photo-1628773822994-80309f7b4a5f?w=600'),
(N'Beetroot',     N'https://images.unsplash.com/photo-1593196488664-34e696ef16b2?w=600'),
(N'Radish',       N'https://images.unsplash.com/photo-1589927986089-35812388d1f4?w=600'),
(N'Turnip',       N'https://images.unsplash.com/photo-1582496378462-0f6c7fc4f8a6?w=600'),
(N'Pumpkin',      N'https://images.unsplash.com/photo-1570586437263-ab629fccc818?w=600'),
(N'Mushroom',     N'https://images.unsplash.com/photo-1518977822534-7049a61ee0c2?w=600'),
(N'Asparagus',    N'https://images.unsplash.com/photo-1515471209610-dae1c92d8777?w=600'),
(N'Artichoke',    N'https://images.unsplash.com/photo-1558030137-0b31d4ecc3b4?w=600'),
(N'Okra',         N'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=600'),
(N'Corn',         N'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=600'),
(N'Green Bean',   N'https://images.unsplash.com/photo-1567375698348-5d9d5ae99de0?w=600'),
(N'Pea',          N'https://images.unsplash.com/photo-1563635707-8c31cccaf2cf?w=600'),

-- ---------- HERBS & SPICES ----------
(N'Oregano',      N'https://images.unsplash.com/photo-1599909533730-060b70b95e5a?w=600'),
(N'Basil',        N'https://images.unsplash.com/photo-1556060999-6ad2dcbd0dc8?w=600'),
(N'Parsley',      N'https://images.unsplash.com/photo-1589927986089-35812388d1f4?w=600'),
(N'Mint',         N'https://images.unsplash.com/photo-1628557010295-03aeab2d2af2?w=600'),
(N'Dill',         N'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?w=600'),
(N'Thyme',        N'https://images.unsplash.com/photo-1600831606258-03bcda59c636?w=600'),
(N'Rosemary',     N'https://images.unsplash.com/photo-1515586000433-45406d8e6662?w=600'),
(N'Sage',         N'https://images.unsplash.com/photo-1615485925600-97237c4fc1ec?w=600'),
(N'Bay Leaf',     N'https://images.unsplash.com/photo-1599909533730-060b70b95e5a?w=600'),
(N'Cinnamon',     N'https://images.unsplash.com/photo-1599639957043-f3aa5c986398?w=600'),
(N'Black Pepper', N'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600'),
(N'Cumin',        N'https://images.unsplash.com/photo-1599909533730-060b70b95e5a?w=600'),
(N'Paprika',      N'https://images.unsplash.com/photo-1599639957043-f3aa5c986398?w=600'),
(N'Saffron',      N'https://images.unsplash.com/photo-1609270914329-4b22a0d58e7b?w=600'),
(N'Nutmeg',       N'https://images.unsplash.com/photo-1599639957043-f3aa5c986398?w=600'),
(N'Cloves',       N'https://images.unsplash.com/photo-1599639957043-f3aa5c986398?w=600'),
(N'Ginger',       N'https://images.unsplash.com/photo-1565071559227-20ab25b7685e?w=600'),
(N'Turmeric',     N'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=600'),
(N'Salt',         N'https://images.unsplash.com/photo-1550477366-d5bf6ccd8e39?w=600'),
(N'Sugar',        N'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=600'),

-- ---------- DAIRY & CHEESE ----------
(N'Milk',         N'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=600'),
(N'Yogurt',       N'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=600'),
(N'Yoghurt',      N'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=600'),
(N'Butter',       N'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=600'),
(N'Feta',         N'https://images.unsplash.com/photo-1559561853-08451507cbe7?w=600'),
(N'Kefalotyri',   N'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=600'),
(N'Graviera',     N'https://images.unsplash.com/photo-1552767059-ce182ead6c1b?w=600'),
(N'Halloumi',     N'https://images.unsplash.com/photo-1599362024908-a6de5bec09d0?w=600'),
(N'Mozzarella',   N'https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=600'),
(N'Parmesan',     N'https://images.unsplash.com/photo-1552767059-ce182ead6c1b?w=600'),
(N'Mizithra',     N'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=600'),
(N'Anthotyro',    N'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=600'),
(N'Cheese',       N'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=600'),
(N'Cream',        N'https://images.unsplash.com/photo-1628088062854-d1870b4553da?w=600'),
(N'Egg',          N'https://images.unsplash.com/photo-1587486913049-53fc88980cfc?w=600'),

-- ---------- MEAT & SEAFOOD ----------
(N'Chicken',      N'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=600'),
(N'Beef',         N'https://images.unsplash.com/photo-1588347818122-45c06415e5ff?w=600'),
(N'Pork',         N'https://images.unsplash.com/photo-1602470520998-f4a52199a3d6?w=600'),
(N'Lamb',         N'https://images.unsplash.com/photo-1603048719539-9ecb4aa395e3?w=600'),
(N'Turkey',       N'https://images.unsplash.com/photo-1574672280600-4accfa5b6f98?w=600'),
(N'Sausage',      N'https://images.unsplash.com/photo-1601041834493-89ed50c52a3e?w=600'),
(N'Bacon',        N'https://images.unsplash.com/photo-1528607929212-2636ec44253e?w=600'),
(N'Ham',          N'https://images.unsplash.com/photo-1612478437306-ea7f1e90ddfb?w=600'),
(N'Salami',       N'https://images.unsplash.com/photo-1528607929212-2636ec44253e?w=600'),
(N'Salmon',       N'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=600'),
(N'Tuna',         N'https://images.unsplash.com/photo-1582415226828-4ec6f09db3e6?w=600'),
(N'Sardine',      N'https://images.unsplash.com/photo-1559737558-2f5a35f4523e?w=600'),
(N'Anchov',       N'https://images.unsplash.com/photo-1559737558-2f5a35f4523e?w=600'),
(N'Shrimp',       N'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=600'),
(N'Prawn',        N'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=600'),
(N'Octopus',      N'https://images.unsplash.com/photo-1615141982883-c7ad0e69fd62?w=600'),
(N'Squid',        N'https://images.unsplash.com/photo-1615141982883-c7ad0e69fd62?w=600'),
(N'Mussel',       N'https://images.unsplash.com/photo-1589185945073-e3b95e73ef58?w=600'),
(N'Cod',          N'https://images.unsplash.com/photo-1498654200943-1088dd4438ae?w=600'),
(N'Fish',         N'https://images.unsplash.com/photo-1498654200943-1088dd4438ae?w=600'),

-- ---------- BAKERY ----------
(N'Baguette',     N'https://images.unsplash.com/photo-1608198093002-ad4e005484ec?w=600'),
(N'Pita',         N'https://images.unsplash.com/photo-1600628421066-f6bda6a7b976?w=600'),
(N'Bagel',        N'https://images.unsplash.com/photo-1585445490387-f47934b73b54?w=600'),
(N'Croissant',    N'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600'),
(N'Muffin',       N'https://images.unsplash.com/photo-1607958996333-41aef7caefaa?w=600'),
(N'Cookie',       N'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=600'),
(N'Cake',         N'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600'),
(N'Pastry',       N'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600'),
(N'Tsoureki',     N'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=600'),
(N'Koulouri',     N'https://images.unsplash.com/photo-1585445490387-f47934b73b54?w=600'),
(N'Biscuit',      N'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=600'),
(N'Rusks',        N'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=600'),
(N'Toast',        N'https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=600'),
(N'Bread',        N'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600'),

-- ---------- OILS & VINEGARS ----------
(N'Olive Oil',    N'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600'),
(N'Sunflower Oil',N'https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=600'),
(N'Vegetable Oil',N'https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=600'),
(N'Balsamic',     N'https://images.unsplash.com/photo-1580983218765-f663bec07b37?w=600'),
(N'Vinegar',      N'https://images.unsplash.com/photo-1580983218765-f663bec07b37?w=600'),

-- ---------- PASTA / RICE / GRAINS / LEGUMES ----------
(N'Spaghetti',    N'https://images.unsplash.com/photo-1608219994488-cc269412b3e4?w=600'),
(N'Penne',        N'https://images.unsplash.com/photo-1551892374-ecf8754cf8b0?w=600'),
(N'Macaroni',     N'https://images.unsplash.com/photo-1551892374-ecf8754cf8b0?w=600'),
(N'Lasagne',      N'https://images.unsplash.com/photo-1611270629569-8b357cb88da9?w=600'),
(N'Orzo',         N'https://images.unsplash.com/photo-1551892374-ecf8754cf8b0?w=600'),
(N'Pasta',        N'https://images.unsplash.com/photo-1551892374-ecf8754cf8b0?w=600'),
(N'Basmati',      N'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600'),
(N'Risotto',      N'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600'),
(N'Rice',         N'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600'),
(N'Couscous',     N'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600'),
(N'Bulgur',       N'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600'),
(N'Oats',         N'https://images.unsplash.com/photo-1517093157656-b9eccef91cb1?w=600'),
(N'Semolina',     N'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600'),
(N'Flour',        N'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600'),
(N'Lentil',       N'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?w=600'),
(N'Chickpea',     N'https://images.unsplash.com/photo-1599059814657-8f46a5f88e38?w=600'),
(N'Fava',         N'https://images.unsplash.com/photo-1599059814657-8f46a5f88e38?w=600'),
(N'Bean',         N'https://images.unsplash.com/photo-1599059814657-8f46a5f88e38?w=600'),

-- ---------- CANNED / PRESERVED / SAUCES ----------
(N'Tomato Sauce', N'https://images.unsplash.com/photo-1608897013039-887f21d8c804?w=600'),
(N'Tomato Paste', N'https://images.unsplash.com/photo-1608897013039-887f21d8c804?w=600'),
(N'Kalamata',     N'https://images.unsplash.com/photo-1579113800032-c38bd7635818?w=600'),
(N'Olives',       N'https://images.unsplash.com/photo-1579113800032-c38bd7635818?w=600'),
(N'Capers',       N'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?w=600'),
(N'Pickles',      N'https://images.unsplash.com/photo-1589135055404-35f8b5a4ddc3?w=600'),
(N'Mustard',      N'https://images.unsplash.com/photo-1528750717929-32abb73d3bd3?w=600'),
(N'Mayo',         N'https://images.unsplash.com/photo-1629401106651-5d4a5b8e35f9?w=600'),
(N'Ketchup',      N'https://images.unsplash.com/photo-1528750717929-32abb73d3bd3?w=600'),
(N'Honey',        N'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=600'),
(N'Marmalade',    N'https://images.unsplash.com/photo-1597528662465-55ece5734101?w=600'),
(N'Jam',          N'https://images.unsplash.com/photo-1597528662465-55ece5734101?w=600'),
(N'Peanut Butter',N'https://images.unsplash.com/photo-1612528443702-f6741f70a049?w=600'),
(N'Tahini',       N'https://images.unsplash.com/photo-1612528443702-f6741f70a049?w=600'),

-- ---------- BAKING / NUTS ----------
(N'Yeast',        N'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600'),
(N'Vanilla',      N'https://images.unsplash.com/photo-1599639957043-f3aa5c986398?w=600'),
(N'Chocolate',    N'https://images.unsplash.com/photo-1511381939415-e44015466834?w=600'),
(N'Cocoa',        N'https://images.unsplash.com/photo-1606312619070-d48b4c652a52?w=600'),
(N'Almond',       N'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=600'),
(N'Walnut',       N'https://images.unsplash.com/photo-1611677498301-e3c7ed3d9d0b?w=600'),
(N'Hazelnut',     N'https://images.unsplash.com/photo-1568097544029-78566badc9c5?w=600'),
(N'Pistachio',    N'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=600'),
(N'Cashew',       N'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=600'),
(N'Raisin',       N'https://images.unsplash.com/photo-1599639957043-f3aa5c986398?w=600'),
(N'Baking',       N'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600'),

-- ---------- SNACKS & CONFECTIONERY ----------
(N'Chips',        N'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=600'),
(N'Crackers',     N'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=600'),
(N'Popcorn',      N'https://images.unsplash.com/photo-1505686994434-e3cc5abf1330?w=600'),
(N'Pretzel',      N'https://images.unsplash.com/photo-1559735555-9dd3bbf77d2d?w=600'),
(N'Candy',        N'https://images.unsplash.com/photo-1582058091505-f87a2e55a40f?w=600'),
(N'Gum',          N'https://images.unsplash.com/photo-1582058091505-f87a2e55a40f?w=600'),
(N'Loukoumi',     N'https://images.unsplash.com/photo-1582058091505-f87a2e55a40f?w=600'),
(N'Halva',        N'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600'),
(N'Baklava',      N'https://images.unsplash.com/photo-1558301211-0d8c8ddee6ec?w=600'),
(N'Ice Cream',    N'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=600'),
(N'Gelato',       N'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=600'),

-- ---------- BEVERAGES ----------
(N'Mineral Water',N'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600'),
(N'Sparkling',    N'https://images.unsplash.com/photo-1581873372796-635b67ca2008?w=600'),
(N'Water',        N'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600'),
(N'Juice',        N'https://images.unsplash.com/photo-1600271886742-f049e533d1ff?w=600'),
(N'Nectar',       N'https://images.unsplash.com/photo-1600271886742-f049e533d1ff?w=600'),
(N'Cola',         N'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=600'),
(N'Lemonade',     N'https://images.unsplash.com/photo-1621263764928-df1444c3a06b?w=600'),
(N'Soda',         N'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=600'),
(N'Tonic',        N'https://images.unsplash.com/photo-1581873372796-635b67ca2008?w=600'),
(N'Energy',       N'https://images.unsplash.com/photo-1622543925917-763c34d1a86e?w=600'),
(N'Beer',         N'https://images.unsplash.com/photo-1608270586620-248524c67de9?w=600'),
(N'Wine',         N'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=600'),
(N'Ouzo',         N'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=600'),
(N'Raki',         N'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=600'),
(N'Tsipouro',     N'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=600'),
(N'Vodka',        N'https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=600'),
(N'Whisky',       N'https://images.unsplash.com/photo-1527281400683-1aae777175f8?w=600'),
(N'Rum',          N'https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=600'),

-- ---------- COFFEE & TEA ----------
(N'Greek Coffee', N'https://images.unsplash.com/photo-1497515114629-f71d768fd07c?w=600'),
(N'Espresso',     N'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600'),
(N'Frappe',       N'https://images.unsplash.com/photo-1497515114629-f71d768fd07c?w=600'),
(N'Coffee',       N'https://images.unsplash.com/photo-1559525839-d9acfd5b8c3c?w=600'),
(N'Mountain Tea', N'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=600'),
(N'Chamomile',    N'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=600'),
(N'Tea',          N'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=600'),

-- ---------- FROZEN ----------
(N'Frozen Pizza', N'https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=600'),
(N'Spanakopita',  N'https://images.unsplash.com/photo-1600628421066-f6bda6a7b976?w=600'),
(N'Tiropita',     N'https://images.unsplash.com/photo-1600628421066-f6bda6a7b976?w=600'),
(N'Fries',        N'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600'),
(N'Nuggets',      N'https://images.unsplash.com/photo-1562967914-608f82629710?w=600'),
(N'Frozen',       N'https://images.unsplash.com/photo-1595778869423-73cf5f5b6b9b?w=600');

PRINT 'Keyword map rows: ' + CAST((SELECT COUNT(*) FROM #ImgMap) AS VARCHAR);

-- ---------------------------------------------------------------------
-- 2) Update by keyword match (longest keyword wins)
-- ---------------------------------------------------------------------
;WITH Matches AS (
    SELECT  p.Id,
            m.ImageUrl,
            rn = ROW_NUMBER() OVER (PARTITION BY p.Id ORDER BY LEN(m.Keyword) DESC)
    FROM    Products p
    JOIN    #ImgMap  m ON p.Name LIKE N'%' + m.Keyword + N'%'
)
UPDATE  p
SET     p.ImageUrl  = m.ImageUrl,
        p.UpdatedAt = SYSUTCDATETIME()
FROM    Products p
JOIN    Matches  m ON m.Id = p.Id AND m.rn = 1;

PRINT 'Step 2 (keyword match) rows updated: ' + CAST(@@ROWCOUNT AS VARCHAR);

-- ---------------------------------------------------------------------
-- 3) Fallback pool for anything still unmatched (NULL / empty
--    ImageUrl or URL not in our map). Cycles through a default pool
--    by Id so neighbours don't repeat.
-- ---------------------------------------------------------------------
IF OBJECT_ID('tempdb..#FallbackPool') IS NOT NULL DROP TABLE #FallbackPool;
CREATE TABLE #FallbackPool (Slot INT PRIMARY KEY, ImageUrl NVARCHAR(500));

INSERT INTO #FallbackPool (Slot, ImageUrl) VALUES
(0,  N'https://images.unsplash.com/photo-1542838132-92c53300491e?w=600'),
(1,  N'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=600'),
(2,  N'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600'),
(3,  N'https://images.unsplash.com/photo-1519996529931-28324d5a630e?w=600'),
(4,  N'https://images.unsplash.com/photo-1566385101042-1a0aa0c1268c?w=600'),
(5,  N'https://images.unsplash.com/photo-1567306226416-28f0efdc88ce?w=600'),
(6,  N'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=600'),
(7,  N'https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?w=600'),
(8,  N'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600'),
(9,  N'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600'),
(10, N'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600'),
(11, N'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=600');

DECLARE @PoolSize INT = (SELECT COUNT(*) FROM #FallbackPool);

;WITH Unmatched AS (
    SELECT  p.Id,
            rn = ROW_NUMBER() OVER (ORDER BY p.Id)
    FROM    Products p
    WHERE   p.ImageUrl IS NULL
       OR   p.ImageUrl = N''
       OR   p.ImageUrl NOT IN (SELECT ImageUrl FROM #ImgMap)
)
UPDATE  p
SET     p.ImageUrl  = fp.ImageUrl,
        p.UpdatedAt = SYSUTCDATETIME()
FROM    Products p
JOIN    Unmatched u  ON u.Id = p.Id
JOIN    #FallbackPool fp ON fp.Slot = ((u.rn - 1) % @PoolSize);

PRINT 'Step 3 (fallback pool) rows updated: ' + CAST(@@ROWCOUNT AS VARCHAR);

-- ---------------------------------------------------------------------
-- 4) Append unique cache-buster (?pid=<Id>) so every row has a
--    distinct URL even if they share the same Unsplash photo.
-- ---------------------------------------------------------------------
UPDATE  p
SET     p.ImageUrl = p.ImageUrl +
                     CASE WHEN CHARINDEX('?', p.ImageUrl) > 0 THEN '&' ELSE '?' END +
                     'pid=' + CAST(p.Id AS VARCHAR(10)),
        p.UpdatedAt = SYSUTCDATETIME()
FROM    Products p
WHERE   p.ImageUrl IS NOT NULL
  AND   p.ImageUrl <> N''
  AND   p.ImageUrl NOT LIKE N'%pid=%';

PRINT 'Step 4 (unique cache-buster) rows updated: ' + CAST(@@ROWCOUNT AS VARCHAR);

-- ---------------------------------------------------------------------
-- 5) Verification
-- ---------------------------------------------------------------------
SELECT  TotalProducts   = COUNT(*),
        WithImage       = SUM(CASE WHEN ImageUrl IS NOT NULL AND ImageUrl <> N'' THEN 1 ELSE 0 END),
        WithoutImage    = SUM(CASE WHEN ImageUrl IS NULL OR ImageUrl = N'' THEN 1 ELSE 0 END),
        UniqueImageUrls = COUNT(DISTINCT ImageUrl)
FROM    Products;

SELECT TOP 20 Id, SKU, Name, ImageUrl
FROM   Products
ORDER  BY Id DESC;

DROP TABLE #ImgMap;
DROP TABLE #FallbackPool;
GO

PRINT 'Image update complete.';
