from django.db import models

class Batch(models.Model):

    batch_no =  models.PositiveIntegerField(primary_key=True)
    date     = models.DateField()
    buying_price = models.DecimalField(max_digits=10, decimal_places=2) # give it in decimal so rounding errors wont happen 
    no_of_chicks = models.IntegerField()


class BatchExpense(models.Model):

    batch = models.ForeignKey(Batch, on_delete=models.CASCADE)
    date = models.DateField()
    expense_type = models.CharField(max_length=100)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    notes = models.TextField(blank=True, default='')
    bill_image = models.FileField(upload_to='bills/%Y/%m/', blank=True, null=True)


class MortalityRate(models.Model):

    batch = models.ForeignKey(Batch, on_delete=models.CASCADE)
    date = models.DateTimeField()
    no_of_deaths = models.IntegerField()
    reason_of_death = models.CharField(max_length=255)


class InfraExpense(models.Model):

    date = models.DateField()
    expense_type = models.CharField(max_length=100)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    notes = models.TextField(blank=True, default='')
    bill_image = models.FileField(upload_to='bills/infra/%Y/%m/', blank=True, null=True)

class CustomerDetail(models.Model):
    CUSTOMER_CATEGORY_CHOICES = [
        ('restaurant', 'Restaurant Owner'),
        ('butcher', 'Butcher Shop Owner'),
        ('individual', 'Individual Person'),
        ('market', 'Sold at Market'),
        ('business', 'Business Owner'),
    ]

    customer_id = models.IntegerField(primary_key=True)
    customer_name = models.CharField(max_length=100)
    contact_number = models.CharField(max_length=15)
    email = models.EmailField(blank=True, default='')
    address = models.TextField(blank=True, default='')
    category = models.CharField(max_length=50, choices=CUSTOMER_CATEGORY_CHOICES, default='individual')
    sub_category = models.CharField(max_length=100, blank=True, default='')


class BatchSale(models.Model):
    SALE_TYPE_CHOICES = [
        ('meat', 'Meat Sale'),
        ('breeding', 'Breeding Sale'),
    ]
    PAYMENT_METHOD_CHOICES = [
        ('cash', 'Cash'),
        ('gpay', 'GPay / UPI'),
    ]

    batch = models.ForeignKey(Batch, on_delete=models.CASCADE)
    date = models.DateField()
    sale_type = models.CharField(max_length=20, choices=SALE_TYPE_CHOICES, default='meat')
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES, default='cash')
    no_of_hens = models.IntegerField()
    no_of_roosters = models.IntegerField()
    kg = models.DecimalField(max_digits=10, decimal_places=3, null=True, blank=True)
    price_per_kg = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    price_per_bird = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    customer = models.ForeignKey(CustomerDetail, on_delete=models.CASCADE, null=True, blank=True)


class VaccinationRecord(models.Model):
    batch = models.ForeignKey(Batch, on_delete=models.CASCADE)
    day = models.IntegerField()
    vaccine_name = models.CharField(max_length=150)
    disease = models.CharField(max_length=150)
    dosage = models.CharField(max_length=150, default='', blank=True)
    route = models.CharField(max_length=100, default='Drinking Water')
    scheduled_date = models.DateField()
    is_completed = models.BooleanField(default=False)
    administered_date = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['day', 'scheduled_date']

    def __str__(self):
        return f"Batch {self.batch_id} - Day {self.day} {self.vaccine_name}"