-- ============================================================================
-- Morgan Smart Mart — 250 Product Seed Script
-- Adds SKU00051 through SKU00300
-- Greek/Mediterranean themed supermarket products
-- Assumes BrandId 1-3 and SubcategoryId 1-3 exist (from earlier seeding)
-- ============================================================================

USE MorganSmartMartDb;
GO

SET NOCOUNT ON;

-- Product pool with curated Greek/Mediterranean items
DECLARE @Pool TABLE (
    Idx INT IDENTITY(1,1),
    Name NVARCHAR(200),
    Description NVARCHAR(500),
    ImageUrl NVARCHAR(500),
    Unit NVARCHAR(20),
    BasePrice DECIMAL(18,2)
);

INSERT INTO @Pool (Name, Description, ImageUrl, Unit, BasePrice) VALUES
-- Fruits (Fresh)
(N'Oranges Navel 1kg', N'Sweet juicy Greek oranges', N'https://images.unsplash.com/photo-1547514701-42782101795e?w=400', N'kg', 2.50),
(N'Red Apples 1kg', N'Crisp premium red apples', N'https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?w=400', N'kg', 3.20),
(N'Green Apples 1kg', N'Tart Granny Smith apples', N'https://images.unsplash.com/photo-1619546813926-a78fa6372cd2?w=400', N'kg', 3.10),
(N'Bananas 1kg', N'Ripe Cavendish bananas', N'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400', N'kg', 1.90),
(N'Strawberries 500g', N'Sweet red strawberries', N'https://images.unsplash.com/photo-1587393855524-087f83d95bc9?w=400', N'pack', 4.50),
(N'Blueberries 250g', N'Antioxidant-rich blueberries', N'https://images.unsplash.com/photo-1498557850523-fd3d118b962e?w=400', N'pack', 5.80),
(N'Watermelon', N'Large sweet watermelon', N'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400', N'pc', 6.90),
(N'Cantaloupe Melon', N'Sweet orange-fleshed melon', N'https://images.unsplash.com/photo-1571575173700-afb9492e6a50?w=400', N'pc', 4.50),
(N'Grapes Red 500g', N'Seedless red grapes', N'https://images.unsplash.com/photo-1537640538966-79f369143f8f?w=400', N'pack', 3.90),
(N'Grapes Green 500g', N'Seedless green grapes', N'https://images.unsplash.com/photo-1509820329956-7b92c7eec3d7?w=400', N'pack', 3.80),
(N'Peaches 1kg', N'Juicy ripe peaches', N'https://images.unsplash.com/photo-1629828874514-c59607bf94d9?w=400', N'kg', 3.40),
(N'Plums 500g', N'Sweet dark plums', N'https://images.unsplash.com/photo-1574570231616-bb28d8e8e8f1?w=400', N'pack', 2.90),
(N'Cherries 500g', N'Fresh sweet cherries', N'https://images.unsplash.com/photo-1528821128474-27f963b062bf?w=400', N'pack', 6.90),
(N'Lemons 1kg', N'Greek Meyer lemons', N'https://images.unsplash.com/photo-1582287014914-1db836ac8e60?w=400', N'kg', 2.40),
(N'Limes 500g', N'Fresh green limes', N'https://images.unsplash.com/photo-1622957461168-202e611bc2a3?w=400', N'pack', 2.80),
(N'Pineapple', N'Sweet tropical pineapple', N'https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=400', N'pc', 4.20),
(N'Mango', N'Sweet ripe mango', N'https://images.unsplash.com/photo-1553279768-865429fa0078?w=400', N'pc', 2.90),
(N'Kiwi 500g', N'Green kiwi fruit', N'https://images.unsplash.com/photo-1585059895524-72359e06133a?w=400', N'pack', 3.20),
(N'Pomegranate', N'Antioxidant-rich pomegranate', N'https://images.unsplash.com/photo-1607285195786-cc64a05fce1b?w=400', N'pc', 2.50),
(N'Figs 500g', N'Sweet Greek figs', N'https://images.unsplash.com/photo-1601379327928-bedfaf9da6d0?w=400', N'pack', 4.90),

-- Vegetables (Fresh)
(N'Tomatoes 1kg', N'Ripe red vine tomatoes', N'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400', N'kg', 2.20),
(N'Cherry Tomatoes 500g', N'Sweet cherry tomatoes', N'https://images.unsplash.com/photo-1546470427-227b9d4ac8bf?w=400', N'pack', 2.80),
(N'Cucumber 3pc', N'Fresh green cucumbers', N'https://images.unsplash.com/photo-1604977042946-1eecc30f269e?w=400', N'pack', 1.80),
(N'Bell Peppers Red 500g', N'Sweet red bell peppers', N'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=400', N'pack', 3.20),
(N'Bell Peppers Green 500g', N'Fresh green bell peppers', N'https://images.unsplash.com/photo-1525607551862-4d197d17c670?w=400', N'pack', 2.90),
(N'Bell Peppers Yellow 500g', N'Sweet yellow bell peppers', N'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=400', N'pack', 3.20),
(N'Eggplant 1kg', N'Purple Mediterranean eggplant', N'https://images.unsplash.com/photo-1659261200833-ec8761558af7?w=400', N'kg', 2.40),
(N'Zucchini 1kg', N'Fresh green zucchini', N'https://images.unsplash.com/photo-1583119912267-cc97c911e416?w=400', N'kg', 2.10),
(N'Onions Red 1kg', N'Sweet red onions', N'https://images.unsplash.com/photo-1620574387735-3624d75b2dbc?w=400', N'kg', 1.50),
(N'Onions Yellow 1kg', N'Yellow cooking onions', N'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400', N'kg', 1.20),
(N'Garlic 200g', N'Fresh garlic bulbs', N'https://images.unsplash.com/photo-1615477550927-6ec8445fefaf?w=400', N'pack', 2.50),
(N'Potatoes 2kg', N'Greek potatoes', N'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400', N'pack', 2.40),
(N'Sweet Potato 1kg', N'Orange sweet potatoes', N'https://images.unsplash.com/photo-1596097635121-14b38c5d7c64?w=400', N'kg', 2.80),
(N'Carrots 1kg', N'Fresh crisp carrots', N'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400', N'kg', 1.60),
(N'Broccoli', N'Fresh green broccoli', N'https://images.unsplash.com/photo-1459411621453-7b03977f4bfc?w=400', N'pc', 2.20),
(N'Cauliflower', N'Fresh white cauliflower', N'https://images.unsplash.com/photo-1568584711271-6c929fb49b60?w=400', N'pc', 2.50),
(N'Spinach 500g', N'Fresh leafy spinach', N'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=400', N'pack', 2.20),
(N'Lettuce Iceberg', N'Crisp iceberg lettuce', N'https://images.unsplash.com/photo-1622205313162-be1d5712a43f?w=400', N'pc', 1.50),
(N'Lettuce Romaine', N'Fresh romaine hearts', N'https://images.unsplash.com/photo-1556801712-76c8eb07bbc9?w=400', N'pack', 2.20),
(N'Cabbage', N'Fresh green cabbage', N'https://images.unsplash.com/photo-1551888419-7b7a520fe0ca?w=400', N'pc', 1.80),
(N'Kale 300g', N'Nutrient-rich kale', N'https://images.unsplash.com/photo-1524179091875-bf99a9a6af57?w=400', N'pack', 2.80),
(N'Mushrooms 500g', N'Fresh button mushrooms', N'https://images.unsplash.com/photo-1552825897-bb5efa86eab1?w=400', N'pack', 3.20),
(N'Okra 500g', N'Fresh Greek okra', N'https://images.unsplash.com/photo-1632170568253-8bdc9e03a4cc?w=400', N'pack', 2.90),
(N'Beetroot 1kg', N'Fresh red beetroot', N'https://images.unsplash.com/photo-1593280359364-5242f1958068?w=400', N'kg', 2.20),
(N'Radish 500g', N'Fresh red radishes', N'https://images.unsplash.com/photo-1590759668628-05b0fc34bb70?w=400', N'pack', 1.80),

-- Herbs & Spices
(N'Fresh Basil Bunch', N'Aromatic Greek basil', N'https://images.unsplash.com/photo-1618375569909-3c8616cf7733?w=400', N'pc', 1.50),
(N'Fresh Parsley Bunch', N'Flat leaf parsley', N'https://images.unsplash.com/photo-1629728947684-35a0d4afb842?w=400', N'pc', 1.20),
(N'Fresh Dill Bunch', N'Aromatic fresh dill', N'https://images.unsplash.com/photo-1592515595244-d5d03f7d0e7f?w=400', N'pc', 1.30),
(N'Fresh Mint Bunch', N'Garden fresh mint', N'https://images.unsplash.com/photo-1628557044797-f21a177c37ec?w=400', N'pc', 1.20),
(N'Fresh Rosemary', N'Mediterranean rosemary', N'https://images.unsplash.com/photo-1515586000433-45406d8e6662?w=400', N'pc', 1.50),
(N'Dried Oregano 50g', N'Greek mountain oregano', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 2.80),
(N'Dried Thyme 50g', N'Wild Greek thyme', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 2.60),
(N'Bay Leaves 20g', N'Whole bay leaves', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 2.20),
(N'Black Pepper 100g', N'Ground black pepper', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 3.50),
(N'Sea Salt 500g', N'Mediterranean sea salt', N'https://images.unsplash.com/photo-1518110925495-b37fef5ba569?w=400', N'pack', 2.40),
(N'Paprika Sweet 100g', N'Sweet paprika powder', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 3.20),
(N'Cinnamon Ground 50g', N'Ground Ceylon cinnamon', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 3.80),
(N'Cumin Ground 100g', N'Ground cumin', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 3.20),
(N'Turmeric 100g', N'Ground turmeric', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 2.90),
(N'Chili Flakes 50g', N'Red chili pepper flakes', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 2.80),

-- Dairy & Cheese
(N'Feta PDO 200g', N'Traditional Greek feta', N'https://images.unsplash.com/photo-1559561853-08451507cbe7?w=400', N'pack', 4.50),
(N'Feta PDO 400g', N'Greek feta family pack', N'https://images.unsplash.com/photo-1559561853-08451507cbe7?w=400', N'pack', 7.90),
(N'Halloumi 250g', N'Grilling halloumi cheese', N'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400', N'pack', 5.50),
(N'Graviera 300g', N'Cretan graviera cheese', N'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400', N'pack', 6.80),
(N'Kasseri 250g', N'Greek kasseri cheese', N'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400', N'pack', 5.90),
(N'Manouri 300g', N'Soft whey cheese', N'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400', N'pack', 7.20),
(N'Mozzarella 125g', N'Fresh mozzarella ball', N'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400', N'pack', 3.20),
(N'Parmigiano 200g', N'Aged Italian parmesan', N'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400', N'pack', 8.90),
(N'Cheddar Mature 200g', N'Aged English cheddar', N'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400', N'pack', 4.80),
(N'Cream Cheese 200g', N'Spreadable cream cheese', N'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400', N'pack', 3.20),
(N'Greek Yogurt 500g', N'Traditional Greek yogurt', N'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400', N'pack', 3.80),
(N'Greek Yogurt 2kg', N'Family pack Greek yogurt', N'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400', N'pack', 9.90),
(N'Strained Yogurt 1kg', N'Thick strained yogurt', N'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400', N'pack', 5.80),
(N'Fruit Yogurt 150g', N'Strawberry fruit yogurt', N'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400', N'pc', 1.20),
(N'Whole Milk 1L', N'Fresh Greek whole milk', N'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400', N'L', 1.80),
(N'Low Fat Milk 1L', N'Low fat fresh milk', N'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400', N'L', 1.80),
(N'Almond Milk 1L', N'Unsweetened almond milk', N'https://images.unsplash.com/photo-1553909489-cd47e0ef937f?w=400', N'L', 3.20),
(N'Butter 250g', N'Greek butter unsalted', N'https://images.unsplash.com/photo-1589985270958-bf087b2d7ed7?w=400', N'pack', 4.20),
(N'Heavy Cream 200ml', N'Whipping cream', N'https://images.unsplash.com/photo-1589985270958-bf087b2d7ed7?w=400', N'pack', 2.50),
(N'Eggs Free Range 10pc', N'Free range large eggs', N'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=400', N'pack', 3.80),
(N'Eggs Organic 6pc', N'Organic free range eggs', N'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=400', N'pack', 3.50),

-- Meat & Seafood
(N'Chicken Breast 500g', N'Fresh chicken breast fillets', N'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=400', N'pack', 5.90),
(N'Chicken Thighs 1kg', N'Boneless chicken thighs', N'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=400', N'kg', 6.80),
(N'Whole Chicken 1.5kg', N'Fresh whole chicken', N'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=400', N'pc', 7.50),
(N'Beef Minced 500g', N'Lean minced beef', N'https://images.unsplash.com/photo-1588168333986-5078d3ae3976?w=400', N'pack', 6.90),
(N'Beef Steak 300g', N'Premium sirloin steak', N'https://images.unsplash.com/photo-1588168333986-5078d3ae3976?w=400', N'pack', 9.80),
(N'Lamb Chops 500g', N'Fresh lamb chops', N'https://images.unsplash.com/photo-1603048297172-c92544798d5a?w=400', N'pack', 12.50),
(N'Pork Chops 500g', N'Fresh pork chops', N'https://images.unsplash.com/photo-1551292831-023188e78222?w=400', N'pack', 6.20),
(N'Pork Souvlaki 500g', N'Traditional pork souvlaki', N'https://images.unsplash.com/photo-1551292831-023188e78222?w=400', N'pack', 7.20),
(N'Bacon 200g', N'Smoked bacon slices', N'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=400', N'pack', 4.20),
(N'Ham Sliced 200g', N'Greek cooked ham', N'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=400', N'pack', 3.80),
(N'Prosciutto 100g', N'Italian dry-cured ham', N'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=400', N'pack', 5.90),
(N'Salami 200g', N'Greek salami slices', N'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=400', N'pack', 4.50),
(N'Salmon Fillet 300g', N'Fresh Atlantic salmon', N'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=400', N'pack', 9.90),
(N'Sea Bass 1kg', N'Fresh Mediterranean sea bass', N'https://images.unsplash.com/photo-1544943910-4c1dc44aab44?w=400', N'kg', 14.90),
(N'Prawns 500g', N'Large tiger prawns', N'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=400', N'pack', 9.80),
(N'Octopus Frozen 500g', N'Mediterranean octopus', N'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=400', N'pack', 8.20),
(N'Calamari 500g', N'Fresh calamari rings', N'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=400', N'pack', 6.90),
(N'Anchovy Fillets 80g', N'Cured anchovy fillets', N'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=400', N'pack', 3.50),
(N'Tuna Canned 160g', N'Tuna in olive oil', N'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=400', N'pc', 2.80),
(N'Sardines Canned 120g', N'Sardines in olive oil', N'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=400', N'pc', 2.20),

-- Bakery
(N'White Bread 500g', N'Fresh white bread loaf', N'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400', N'pc', 1.80),
(N'Whole Wheat Bread 500g', N'Whole wheat bread', N'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400', N'pc', 2.20),
(N'Sourdough 600g', N'Artisan sourdough loaf', N'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400', N'pc', 3.80),
(N'Pita Bread 6pc', N'Greek pita bread', N'https://images.unsplash.com/photo-1590418606746-018840f9cd0f?w=400', N'pack', 2.50),
(N'Bagels 4pc', N'Fresh plain bagels', N'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400', N'pack', 3.20),
(N'Croissants 4pc', N'Butter croissants', N'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400', N'pack', 3.60),
(N'Muffins 6pc', N'Blueberry muffins', N'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400', N'pack', 4.20),
(N'Spanakopita 500g', N'Spinach filo pie', N'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400', N'pack', 5.90),
(N'Tiropita 500g', N'Greek cheese pie', N'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400', N'pack', 5.50),
(N'Baklava 300g', N'Traditional Greek baklava', N'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400', N'pack', 6.80),
(N'Koulouri 4pc', N'Sesame bread rings', N'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400', N'pack', 3.20),
(N'Melomakarona 300g', N'Greek honey cookies', N'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400', N'pack', 4.80),
(N'Kourabiedes 300g', N'Almond butter cookies', N'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400', N'pack', 4.90),
(N'Rusks 250g', N'Cretan barley rusks', N'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400', N'pack', 3.20),

-- Pantry staples - Oils & Vinegars
(N'Extra Virgin Olive Oil 1L', N'Greek PDO extra virgin olive oil', N'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400', N'L', 12.90),
(N'Extra Virgin Olive Oil 500ml', N'Premium Kalamata olive oil', N'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400', N'pc', 6.90),
(N'Olive Oil 5L', N'Family size olive oil', N'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400', N'pc', 48.90),
(N'Sunflower Oil 1L', N'Refined sunflower oil', N'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400', N'L', 3.80),
(N'Vegetable Oil 1L', N'All-purpose vegetable oil', N'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400', N'L', 3.50),
(N'Balsamic Vinegar 250ml', N'Aged Italian balsamic', N'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400', N'pc', 4.90),
(N'Red Wine Vinegar 500ml', N'Traditional red vinegar', N'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400', N'pc', 2.80),
(N'Apple Cider Vinegar 500ml', N'Organic apple vinegar', N'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400', N'pc', 3.20),

-- Pantry - Pasta, Rice, Grains
(N'Spaghetti 500g', N'Premium durum wheat spaghetti', N'https://images.unsplash.com/photo-1551462147-ff29053bfc14?w=400', N'pack', 1.80),
(N'Penne 500g', N'Penne rigate pasta', N'https://images.unsplash.com/photo-1551462147-ff29053bfc14?w=400', N'pack', 1.80),
(N'Fusilli 500g', N'Spiral fusilli pasta', N'https://images.unsplash.com/photo-1551462147-ff29053bfc14?w=400', N'pack', 1.80),
(N'Orzo Kritharaki 500g', N'Greek orzo pasta', N'https://images.unsplash.com/photo-1551462147-ff29053bfc14?w=400', N'pack', 1.90),
(N'Lasagna Sheets 500g', N'Egg lasagna sheets', N'https://images.unsplash.com/photo-1551462147-ff29053bfc14?w=400', N'pack', 2.80),
(N'Basmati Rice 1kg', N'Long grain basmati rice', N'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400', N'pack', 3.20),
(N'Arborio Rice 500g', N'Italian risotto rice', N'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400', N'pack', 3.80),
(N'Brown Rice 1kg', N'Whole grain brown rice', N'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400', N'pack', 3.50),
(N'Quinoa 500g', N'Organic white quinoa', N'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400', N'pack', 5.90),
(N'Bulgur Wheat 500g', N'Middle eastern bulgur', N'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400', N'pack', 2.80),
(N'Couscous 500g', N'Traditional couscous', N'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400', N'pack', 2.50),

-- Pantry - Legumes
(N'Red Lentils 500g', N'Organic red lentils', N'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400', N'pack', 2.80),
(N'Green Lentils 500g', N'Greek green lentils', N'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400', N'pack', 2.50),
(N'Chickpeas 500g', N'Dried chickpeas', N'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400', N'pack', 2.40),
(N'White Beans 500g', N'Greek white beans', N'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400', N'pack', 2.30),
(N'Black Beans 500g', N'Dried black beans', N'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400', N'pack', 2.50),

-- Pantry - Canned & Preserved
(N'Kalamata Olives 500g', N'Greek Kalamata olives PDO', N'https://images.unsplash.com/photo-1611171711791-b34b41b1e7b7?w=400', N'pack', 5.80),
(N'Green Olives 500g', N'Large green olives', N'https://images.unsplash.com/photo-1611171711791-b34b41b1e7b7?w=400', N'pack', 4.90),
(N'Stuffed Olives 200g', N'Green olives stuffed with peppers', N'https://images.unsplash.com/photo-1611171711791-b34b41b1e7b7?w=400', N'pack', 3.20),
(N'Sun-Dried Tomatoes 200g', N'Sun-dried tomatoes in oil', N'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400', N'pack', 4.50),
(N'Capers 100g', N'Mediterranean capers', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 2.80),
(N'Tomato Passata 500g', N'Smooth tomato passata', N'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400', N'pc', 1.80),
(N'Tomato Paste 200g', N'Concentrated tomato paste', N'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400', N'pc', 1.40),
(N'Chopped Tomatoes 400g', N'Italian chopped tomatoes', N'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400', N'pc', 1.20),
(N'Pickles 500g', N'Dill pickles', N'https://images.unsplash.com/photo-1604977042946-1eecc30f269e?w=400', N'pack', 2.90),
(N'Pesto 190g', N'Genovese basil pesto', N'https://images.unsplash.com/photo-1618375569909-3c8616cf7733?w=400', N'pc', 3.80),
(N'Tahini 300g', N'Sesame seed paste', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 4.90),
(N'Hummus 200g', N'Traditional hummus', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 3.20),
(N'Tzatziki 200g', N'Greek cucumber yogurt dip', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 2.90),
(N'Taramasalata 200g', N'Greek fish roe dip', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 3.80),

-- Pantry - Sweeteners & Honey
(N'Honey Greek 450g', N'Pure Greek honey', N'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400', N'pc', 8.90),
(N'Honey Thyme 450g', N'Wild thyme honey', N'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400', N'pc', 10.50),
(N'Honey Pine 450g', N'Pine forest honey', N'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400', N'pc', 9.80),
(N'White Sugar 1kg', N'Refined white sugar', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 1.20),
(N'Brown Sugar 500g', N'Golden brown sugar', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 1.80),
(N'Icing Sugar 500g', N'Powdered icing sugar', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 1.60),

-- Pantry - Baking
(N'Flour All Purpose 1kg', N'All-purpose white flour', N'https://images.unsplash.com/photo-1574323347407-f5e1ac6d020c?w=400', N'pack', 1.80),
(N'Flour Whole Wheat 1kg', N'Whole wheat flour', N'https://images.unsplash.com/photo-1574323347407-f5e1ac6d020c?w=400', N'pack', 2.20),
(N'Baking Powder 100g', N'Double acting baking powder', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 2.20),
(N'Baking Soda 200g', N'Pure baking soda', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 1.50),
(N'Yeast Dry 50g', N'Active dry yeast', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 2.20),
(N'Vanilla Extract 50ml', N'Pure vanilla extract', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pc', 4.50),
(N'Cocoa Powder 200g', N'Dark cocoa powder', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 3.80),
(N'Dark Chocolate Chips 200g', N'Semi-sweet chocolate chips', N'https://images.unsplash.com/photo-1599909533953-8e3beb4ae8c4?w=400', N'pack', 3.90),

-- Snacks & Confectionery
(N'Dark Chocolate 100g', N'70% dark chocolate', N'https://images.unsplash.com/photo-1549007994-cb92caebd54b?w=400', N'pc', 2.80),
(N'Milk Chocolate 100g', N'Creamy milk chocolate', N'https://images.unsplash.com/photo-1549007994-cb92caebd54b?w=400', N'pc', 2.50),
(N'Chocolate Hazelnut 100g', N'Hazelnut chocolate', N'https://images.unsplash.com/photo-1549007994-cb92caebd54b?w=400', N'pc', 2.90),
(N'Nutella Spread 400g', N'Hazelnut chocolate spread', N'https://images.unsplash.com/photo-1549007994-cb92caebd54b?w=400', N'pc', 4.90),
(N'Peanut Butter 500g', N'Smooth peanut butter', N'https://images.unsplash.com/photo-1621939514649-280e2ee25f60?w=400', N'pc', 4.50),
(N'Almonds Raw 250g', N'Raw whole almonds', N'https://images.unsplash.com/photo-1508747703725-719777637510?w=400', N'pack', 5.80),
(N'Walnuts 250g', N'Shelled walnut halves', N'https://images.unsplash.com/photo-1508747703725-719777637510?w=400', N'pack', 6.50),
(N'Pistachios Salted 200g', N'Roasted salted pistachios', N'https://images.unsplash.com/photo-1508747703725-719777637510?w=400', N'pack', 7.90),
(N'Cashews Roasted 200g', N'Salted roasted cashews', N'https://images.unsplash.com/photo-1508747703725-719777637510?w=400', N'pack', 6.20),
(N'Mixed Nuts 300g', N'Premium mixed nuts', N'https://images.unsplash.com/photo-1508747703725-719777637510?w=400', N'pack', 7.50),
(N'Raisins 250g', N'Golden sultana raisins', N'https://images.unsplash.com/photo-1508747703725-719777637510?w=400', N'pack', 3.20),
(N'Dates 250g', N'Medjool dates', N'https://images.unsplash.com/photo-1508747703725-719777637510?w=400', N'pack', 5.90),
(N'Potato Chips 150g', N'Salted potato chips', N'https://images.unsplash.com/photo-1613919113640-25732ec5e61f?w=400', N'pack', 2.20),
(N'BBQ Chips 150g', N'Barbecue potato chips', N'https://images.unsplash.com/photo-1613919113640-25732ec5e61f?w=400', N'pack', 2.30),
(N'Tortilla Chips 200g', N'Salted corn tortilla chips', N'https://images.unsplash.com/photo-1613919113640-25732ec5e61f?w=400', N'pack', 2.80),
(N'Crackers 200g', N'Water crackers', N'https://images.unsplash.com/photo-1613919113640-25732ec5e61f?w=400', N'pack', 2.20),
(N'Cookies Chocolate 200g', N'Chocolate chip cookies', N'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=400', N'pack', 2.90),
(N'Cookies Oat 200g', N'Oat and honey cookies', N'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=400', N'pack', 2.80),
(N'Granola Bars 5pc', N'Honey oat granola bars', N'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=400', N'pack', 3.50),

-- Beverages - Water, Juice
(N'Mineral Water 1.5L', N'Natural mineral water', N'https://images.unsplash.com/photo-1560508180-03f285f67ded?w=400', N'L', 0.80),
(N'Sparkling Water 1L', N'Greek sparkling water', N'https://images.unsplash.com/photo-1560508180-03f285f67ded?w=400', N'L', 1.20),
(N'Mineral Water 6x1.5L', N'Mineral water pack', N'https://images.unsplash.com/photo-1560508180-03f285f67ded?w=400', N'pack', 3.90),
(N'Orange Juice 1L', N'100% orange juice', N'https://images.unsplash.com/photo-1560508180-03f285f67ded?w=400', N'L', 2.80),
(N'Apple Juice 1L', N'100% apple juice', N'https://images.unsplash.com/photo-1560508180-03f285f67ded?w=400', N'L', 2.80),
(N'Cranberry Juice 1L', N'Cranberry juice drink', N'https://images.unsplash.com/photo-1560508180-03f285f67ded?w=400', N'L', 3.20),

-- Beverages - Soft Drinks
(N'Cola 2L', N'Cola soft drink', N'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400', N'L', 2.20),
(N'Cola Zero 2L', N'Zero sugar cola', N'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400', N'L', 2.20),
(N'Lemonade 2L', N'Sparkling lemonade', N'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400', N'L', 2.10),
(N'Orange Soda 2L', N'Orange flavored soda', N'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400', N'L', 2.10),
(N'Energy Drink 250ml', N'Energy drink can', N'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400', N'pc', 1.80),
(N'Iced Tea 1.5L', N'Lemon iced tea', N'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400', N'L', 2.40),

-- Beverages - Coffee, Tea
(N'Greek Coffee 200g', N'Traditional Greek coffee', N'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400', N'pack', 4.20),
(N'Espresso Beans 250g', N'Italian espresso beans', N'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400', N'pack', 6.90),
(N'Filter Coffee 500g', N'Ground filter coffee', N'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400', N'pack', 7.80),
(N'Instant Coffee 200g', N'Freeze dried coffee', N'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400', N'pc', 6.20),
(N'Chamomile Tea 20pc', N'Chamomile tea bags', N'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400', N'pack', 2.80),
(N'Mountain Tea 50g', N'Greek mountain tea', N'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400', N'pack', 3.90),
(N'Black Tea 25pc', N'English breakfast tea', N'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400', N'pack', 2.50),
(N'Green Tea 25pc', N'Premium green tea', N'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400', N'pack', 2.90),

-- Frozen
(N'Frozen Peas 500g', N'Garden peas frozen', N'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400', N'pack', 1.90),
(N'Frozen Mixed Veg 500g', N'Frozen vegetable mix', N'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400', N'pack', 2.20),
(N'French Fries 1kg', N'Frozen french fries', N'https://images.unsplash.com/photo-1613919113640-25732ec5e61f?w=400', N'pack', 2.80),
(N'Ice Cream Vanilla 1L', N'Premium vanilla ice cream', N'https://images.unsplash.com/photo-1488900128323-21503983a07e?w=400', N'L', 4.90),
(N'Ice Cream Chocolate 1L', N'Rich chocolate ice cream', N'https://images.unsplash.com/photo-1488900128323-21503983a07e?w=400', N'L', 4.90),
(N'Ice Cream Strawberry 500ml', N'Strawberry ice cream', N'https://images.unsplash.com/photo-1488900128323-21503983a07e?w=400', N'pc', 3.20),
(N'Frozen Pizza Margherita', N'Classic margherita pizza', N'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400', N'pc', 4.50),
(N'Frozen Pizza Pepperoni', N'Pepperoni pizza', N'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400', N'pc', 4.90);

-- Number of items in the pool (for wrap-around)
DECLARE @PoolCount INT = (SELECT COUNT(*) FROM @Pool);

-- Generate 250 products starting from SKU 51
;WITH NumberSeq AS (
    SELECT TOP 250
        ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) AS rn
    FROM sys.all_columns
)
INSERT INTO Products
    (SKU, Name, Description, Barcode, ImageUrl, Unit, MRP, SellingPrice, CostPrice, TaxPercent, BrandId, SubcategoryId, CreatedAt, UpdatedAt, IsActive, IsDeleted)
SELECT
    'SKU' + RIGHT('00000' + CAST((n.rn + 50) AS VARCHAR), 5) AS SKU,
    p.Name AS Name,
    p.Description AS Description,
    '520' + RIGHT('0000000000' + CAST((n.rn + 50) * 7 AS VARCHAR), 10) AS Barcode,
    p.ImageUrl AS ImageUrl,
    p.Unit AS Unit,
    CAST(p.BasePrice * 1.12 AS DECIMAL(18,2)) AS MRP,
    CAST(p.BasePrice AS DECIMAL(18,2)) AS SellingPrice,
    CAST(p.BasePrice * 0.65 AS DECIMAL(18,2)) AS CostPrice,
    13.00 AS TaxPercent,
    ((n.rn - 1) % 3) + 1 AS BrandId,
    ((n.rn - 1) % 3) + 1 AS SubcategoryId,
    GETDATE() AS CreatedAt,
    NULL AS UpdatedAt,
    1 AS IsActive,
    0 AS IsDeleted
FROM NumberSeq n
CROSS APPLY (
    SELECT TOP 1 * FROM @Pool
    WHERE Idx = ((n.rn - 1) % @PoolCount) + 1
) p;

-- Show results
SELECT COUNT(*) AS TotalProducts FROM Products;
SELECT TOP 10 Id, SKU, Name, SellingPrice, BrandId, SubcategoryId FROM Products ORDER BY Id DESC;
GO
