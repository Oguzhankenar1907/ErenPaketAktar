sap.ui.define([
    "sap/ui/core/Fragment",
    "sap/m/MessageToast",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/Device",
    "sap/ui/core/format/DateFormat",
    "sap/m/MessageBox",
    "sap/ui/comp/valuehelpdialog/ValueHelpDialog",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/BusyIndicator"
], function (Fragment, MessageToast, Filter, FilterOperator, Device, DateFormat, MessageBox, ValueHelpDialog, JSONModel, BusyIndicator) {
    'use strict';
    return {

        onInit: function (oEvent) {
            var oDataModel = this.getOwnerComponent().getModel("oDataModel");
            this.oMainModel = this.getOwnerComponent().getModel("mainModel");
            this.getView().setModel(this.oMainModel, "mainModel");
            this._initModel();

            // 20 seçim limitini kaldır
            var oTable = this.getView().byId(
                "com.erenho.project::sap.suite.ui.generic.template.ListReport.view.ListReport::PYMBATCH_Bank--responsiveTable"
            );
            if (oTable) {
                oTable.setMultiSelectMode("Default");
            }
        },
        /**
         * Developer: Oğuzhan Kenar
         * Date: 29.01.2026
         */
        onBeforeRebindTableExtension: function (oEvent) {

            var oButtonTab0 = this.byId("onTopluEtkinlestirButton-tab2");
            if (oButtonTab0) {
                oButtonTab0.setVisible(false);
            }

            var oAppointBtn = this.byId("onAppointButton-tab0");
            if (oAppointBtn) {
                oAppointBtn.setVisible(false);
            }

            var oDeleteBtn = this.byId("onDeleteButton-tab2");
            if (oDeleteBtn) {
                oDeleteBtn.setVisible(false);
            }

            var oSmartTable = oEvent.getSource();
            var sEntitySet = oSmartTable.getEntitySet();


            if (sEntitySet === "Item") {
                var oInnerTable = oSmartTable.getTable();
                if (oInnerTable) {
                    oInnerTable.setMultiSelectMode("Default");
                    oInnerTable.setGrowingThreshold(1000);
                }
                var oBindingParams = oEvent.getParameter("bindingParams");
                oBindingParams.filters = oBindingParams.filters || [];
                var oView = this.getView();

                // 1. Ödeyen Firma Adı
                var oPayerCompanyNameInput = oView.byId("payerCompanyNameInput");
                if (oPayerCompanyNameInput && oPayerCompanyNameInput.getValue()) {
                    oBindingParams.filters.push(new sap.ui.model.Filter("Payercompanyname", sap.ui.model.FilterOperator.Contains, oPayerCompanyNameInput.getValue()));
                }

                // 2. Ödeme Talebi
                var oPaymentOrderInput = oView.byId("paymentOrderInput");
                if (oPaymentOrderInput && oPaymentOrderInput.getValue()) {
                    oBindingParams.filters.push(new sap.ui.model.Filter("Paymentorder", sap.ui.model.FilterOperator.EQ, oPaymentOrderInput.getValue()));
                }

                // 3. Ödeme Talebi Kalemi
                var oPaymentLineInput = oView.byId("paymentLineInput");
                if (oPaymentLineInput && oPaymentLineInput.getValue()) {
                    oBindingParams.filters.push(new sap.ui.model.Filter("Paymentline", sap.ui.model.FilterOperator.EQ, oPaymentLineInput.getValue()));
                }

                // 4. Ödeyen Firma
                var oPayerCompanyInput = oView.byId("payerCompanyInput");
                if (oPayerCompanyInput && oPayerCompanyInput.getValue()) {
                    oBindingParams.filters.push(new sap.ui.model.Filter("Payercompany", sap.ui.model.FilterOperator.Contains, oPayerCompanyInput.getValue()));
                }
                // 5. Ödeme Tarihi (Formatlanmış Filtreleme)
                // 5. Ödeme Tarihi (Düz Gün.Ay.Yıl Formatı)
                var oPaymentDatePicker = oView.byId("paymentDatePicker");
                if (oPaymentDatePicker && oPaymentDatePicker.getDateValue()) {
                    var oDate = oPaymentDatePicker.getDateValue();

                    // Tarihi GG.AA.YYYY formatında string'e çeviriyoruz
                    var oDateFormat = sap.ui.core.format.DateFormat.getDateTimeInstance({
                        pattern: "dd.MM.yyyy"
                    });
                    var sFormattedDate = oDateFormat.format(oDate); // Sonuç: "28.01.2026" gibi döner

                    console.log("DEBUG: Filtreye gönderilen tarih formatı: " + sFormattedDate);

                    // Filtreyi Date nesnesi değil, doğrudan String olarak gönderiyoruz
                    oBindingParams.filters.push(new sap.ui.model.Filter("Paymentdate", sap.ui.model.FilterOperator.EQ, sFormattedDate));
                }

                // 6. Para Birimi (Elle yazılan değer)
                var oCurrencyInput = oView.byId("currencyInput");
                if (oCurrencyInput && oCurrencyInput.getValue()) {
                    oBindingParams.filters.push(new sap.ui.model.Filter("Currency", sap.ui.model.FilterOperator.EQ, oCurrencyInput.getValue().toUpperCase()));
                }

                var oPaymentGroupInput = oView.byId("paymentGroupInput");
                if (oPaymentGroupInput && oPaymentGroupInput.getValue()) {
                    oBindingParams.filters.push(new sap.ui.model.Filter("PaymentGroup", sap.ui.model.FilterOperator.EQ, oPaymentGroupInput.getValue()));
                }

                console.log("DEBUG: Manuel filtreler Item tablosuna eklendi.");
            }
        },
        _initModel: function () {
            this.oMainModel.setProperty("/I_HouseBankAccountStdVH", []);
            this.oMainModel.setProperty("/I_PaymentType", []);


        },

        onActive: function (oEvent) {
            var oModel = this.getOwnerComponent().getModel();
            var oContext = this.getView().getBindingContext();

            if (!oContext) {
                MessageBox.error("BindingContext bulunamadı!");
                return;
            }

            var sPaymentBatch = oContext.getProperty("Paymentbatch");

            if (!sPaymentBatch) {
                MessageBox.error("Seçili Paymentbatch değeri bulunamadı!");
                return;
            }

            var sPath = oModel.createKey("/PYMBATCH_Bank", {
                Paymentbatch: sPaymentBatch
            });
            var that = this;

            var oUpdatedData = {
                Paymentbatch: sPaymentBatch,
                Status: "Y",
                Statusx: "Aktif"
            };

            // Güncelleme işlemi ETag olmadan yapılıyor
            oModel.update(sPath, oUpdatedData, {
                success: function () {
                    MessageToast.show("Kayıt başarıyla güncellendi!");
                    oModel.refresh(true);
                },
                error: function (oError) {
                    console.error("Güncelleme hatası:", oError);
                    MessageBox.error("Güncelleme sırasında hata oluştu!");
                }
            });
        },
        onAppointButton: function (oEvent) {
            // Not: Buton artık tab0'da hiç görünmediği için aşağıdaki ID kontrolü
            // normal şartlarda hiç tetiklenmeyecek — ek güvence olarak bırakıldı.
            var sSelectedKey = (oEvent && oEvent.mParameters) ? oEvent.mParameters.id : "";

            if (sSelectedKey === "com.erenho.project::sap.suite.ui.generic.template.ListReport.view.ListReport::PYMBATCH_Bank--onAppointButton-tab0") {
                MessageBox.error("Ödeme talimatı için bu işlev kullanılabilir!");
                return;
            }

            // Yetki kontrolü kaldırıldı - doğrudan dialog açılıyor
            this._openAppointDialog();
        },

        // Yetkili kullanıcı için açılan dialog fonksiyonu
        _openAppointDialog: function () {
            var that = this;
            this._resetDialogData(); // Dialog verilerini sıfırla

            let aData = [];
            let aContexts = this.extensionAPI.getSelectedContexts();
            aContexts.forEach(element => {
                let data = element.getModel().getObject(element.getPath());
                aData.push(data);
            });

            this.oMainModel.setProperty("/SelectedItems", aData);

            // Mevcut dialog'u temizle
            if (this.pDialog) {
                this.pDialog.destroy();
                this.pDialog = null;
            }

            var oView = this.getView();

            Fragment.load({
                name: "com.erenho.project.ext.fragment.appoint",
                type: "XML",
                controller: this
            }).then((oDialog) => {
                this.pDialog = oDialog;
                oView.addDependent(this.pDialog);
                this.pDialog.open();
            });
        },

        _resetDialogData: function () {
            this.oMainModel.setProperty("/selectedBankAccount", {});
            this.oMainModel.setProperty("/selectedPaymentType", []);
            this.oMainModel.setProperty("/selectedPaymentDate", "");
            this._clearAllFilters();
        },


        // Function to open the value help dialog
        onBankAccountValueHelp: function (oEvent) {
            var oInput = oEvent.getSource();
            var oView = this.getView();
            var oModel = this.getView().getModel(); // Assuming the default model is set
            var that = this

            // Create and open the ValueHelpDialog
            if (!this._oValueHelpDialog) {
                Fragment.load({
                    name: "com/erenho/project/ext/fragment/ValueHelpDialog", // Path to the value help dialog fragment
                    controller: this
                }).then(function (oDialog) {
                    this._oValueHelpDialog = oDialog;
                    this.pDialog.setModel(that.oMainModel, "mainModel");
                    oView.addDependent(this._oValueHelpDialog);
                    this._oValueHelpDialog.open();
                }.bind(this));
            } else {
                this._oValueHelpDialog.open();
            }
            oModel.read("/I_HouseBankAccountStdVH", {
                urlParameters: {
                    "$top": 10000
                },
                success: function (oData) {
                    var sData = oData.results;
                    that.oMainModel.setProperty("/I_HouseBankAccountStdVH", sData);
                    this.hideBusyIndicator();
                }.bind(that),
                error: function (oError) {
                    this.hideBusyIndicator();
                    MessageBox.error("Hata: " + oError.message);
                }
            });
        },

        onApplyFilters: function (oEvent) {
            var oModel = this.getView().getModel("mainModel");


            // Eğer tüm veriler daha önce saklanmadıysa, sakla
            var aAllData = oModel.getProperty("/AllData");
            if (!aAllData) {
                aAllData = oModel.getProperty("/I_HouseBankAccountStdVH");
                oModel.setProperty("/AllData", aAllData);
            }
            var normalizeText = function (text) {
                if (!text) return "";
                return text
                    .toUpperCase()
                    .replace(/İ/g, 'I')
                    .replace(/I/g, 'I')
                    .replace(/Ş/g, 'S')
                    .replace(/Ğ/g, 'G')
                    .replace(/Ü/g, 'U')
                    .replace(/Ö/g, 'O')
                    .replace(/Ç/g, 'C');
            };

            // Filtre alanlarındaki değerleri al
            // var sCurrency = sap.ui.getCore().byId("currencyFilter") ? sap.ui.getCore().byId("currencyFilter").getValue().toUpperCase() : "";
            // var sIban = sap.ui.getCore().byId("ibanFilter") ? sap.ui.getCore().byId("ibanFilter").getValue().toUpperCase() : "";
            // var sCompanyCode = sap.ui.getCore().byId("companyCodeFilter") ? sap.ui.getCore().byId("companyCodeFilter").getValue().toUpperCase() : "";
            // var sCompanyName = sap.ui.getCore().byId("companyNameFilter") ? sap.ui.getCore().byId("companyNameFilter").getValue().toUpperCase() : "";
            // var sAccountName = sap.ui.getCore().byId("accountNameFilter") ? sap.ui.getCore().byId("accountNameFilter").getValue().toUpperCase() : "";
            // var sAccountNumber = sap.ui.getCore().byId("accountNumberFilter") ? sap.ui.getCore().byId("accountNumberFilter").getValue().toUpperCase() : "";
            // var sBankCode = sap.ui.getCore().byId("bankCodeFilter") ? sap.ui.getCore().byId("bankCodeFilter").getValue().toUpperCase() : "";
            // var sBankName = sap.ui.getCore().byId("bankNameFilter") ? sap.ui.getCore().byId("bankNameFilter").getValue().toUpperCase() : "";
            var sCurrency = normalizeText(sap.ui.getCore().byId("currencyFilter") ? sap.ui.getCore().byId("currencyFilter").getValue() : "");
            var sIban = normalizeText(sap.ui.getCore().byId("ibanFilter") ? sap.ui.getCore().byId("ibanFilter").getValue() : "");
            var sCompanyCode = normalizeText(sap.ui.getCore().byId("companyCodeFilter") ? sap.ui.getCore().byId("companyCodeFilter").getValue() : "");
            var sCompanyName = normalizeText(sap.ui.getCore().byId("companyNameFilter") ? sap.ui.getCore().byId("companyNameFilter").getValue() : "");
            var sAccountName = normalizeText(sap.ui.getCore().byId("accountNameFilter") ? sap.ui.getCore().byId("accountNameFilter").getValue() : "");
            var sAccountNumber = normalizeText(sap.ui.getCore().byId("accountNumberFilter") ? sap.ui.getCore().byId("accountNumberFilter").getValue() : "");
            var sBankCode = normalizeText(sap.ui.getCore().byId("bankCodeFilter") ? sap.ui.getCore().byId("bankCodeFilter").getValue() : "");
            var sBankName = normalizeText(sap.ui.getCore().byId("bankNameFilter") ? sap.ui.getCore().byId("bankNameFilter").getValue() : "");


            // Model üzerinden filtreleme
            var aFilteredData = aAllData.filter(function (item) {
                return (
                    (!sIban || normalizeText(item.IBAN).includes(sIban)) &&
                    (!sCurrency || normalizeText(item.BankAccountCurrency).includes(sCurrency)) &&
                    (!sCompanyCode || normalizeText(item.CompanyCode).includes(sCompanyCode)) &&
                    (!sCompanyName || normalizeText(item.CompanyCodeName).includes(sCompanyName)) &&
                    (!sAccountName || normalizeText(item.BankAccountDescription).includes(sAccountName)) &&
                    (!sAccountNumber || normalizeText(item.BankAccountNumber).includes(sAccountNumber)) &&
                    (!sBankCode || normalizeText(item.BankNumber).includes(sBankCode)) &&
                    (!sBankName || normalizeText(item.BankName).includes(sBankName))
                );
            });

            // Filtrelenmiş veriyi modele kaydet
            oModel.setProperty("/I_HouseBankAccountStdVH", aFilteredData);
        },

        onCloseValueHelpDialogs: function () {
            if (this._oValueHelpDialog) {
                this._oValueHelpDialog.close();
                this._clearValueHelpFilters(); // İptal tuşunda filtreleri temizle
            }
        },
        _clearValueHelpFilters: function () {
            var oModel = this.getView().getModel("mainModel");

            // Orijinal veriyi geri yükle
            var aAllData = oModel.getProperty("/AllData");
            if (aAllData) {
                oModel.setProperty("/I_HouseBankAccountStdVH", aAllData);
            }

            var oDialog = this._oValueHelpDialog;
            if (!oDialog) return;

            var aFilterIds = [
                "ibanFilter",
                "currencyFilter",
                "companyCodeFilter",
                "companyNameFilter",
                "accountNameFilter",
                "accountNumberFilter",
                "bankCodeFilter",
                "bankNameFilter"
            ];

            aFilterIds.forEach(function (sId) {
                // Fragment içindeki input alanlarını temizle
                var oInput = oDialog.findAggregatedObjects(true, function (o) {
                    return o.getId().endsWith(sId);
                })[0];

                if (oInput) {
                    oInput.setValue("");
                }
            });
        },

        onPaymentValueHelp: function (oEvent) {
            var oInput = oEvent.getSource();
            var oView = this.getView();
            var oModel = this.getView().getModel(); // Assuming the default model is set
            var that = this

            // Create and open the ValueHelpDialog
            if (!this._oValueHelpDialogPayment) {
                Fragment.load({
                    name: "com/erenho/project/ext/fragment/ValueHelpDialogPayment", // Path to the value help dialog fragment
                    controller: this
                }).then(function (oDialog) {
                    this._oValueHelpDialogPayment = oDialog;
                    this.pDialog.setModel(that.oMainModel, "mainModel");
                    oView.addDependent(this._oValueHelpDialogPayment);
                    this._oValueHelpDialogPayment.open();
                }.bind(this));
            } else {
                this._oValueHelpDialogPayment.open();
            }
            oModel.read("/I_PaymentType", {
                success: function (oData) {
                    var sData = oData.results;
                    that.oMainModel.setProperty("/I_PaymentType", sData);
                }.bind(that),
                error: function (oError) {
                    MessageBox.error("Hata: " + oError.message);
                }
            });
        },
        onSelectPaymentDate: function (oEvent) {
            // Kullanıcı tarih seçtiğinde tetiklenir
            var oDatePicker = oEvent.getSource();
            var oSelectedDate = oDatePicker.getDateValue(); // Seçilen tarihi al
            if (oSelectedDate) {
                // Tarih seçildiyse, date formatına göre işlemler yapabilirsiniz
                var oDateFormat = DateFormat.getInstance({ pattern: "dd/MM/yyyy" });
                var sFormattedDate = oDateFormat.format(oSelectedDate);
                this.oMainModel.setProperty("/selectedPaymentDate", sFormattedDate); // Seçilen tarihi modele kaydet
            } else {
                MessageToast.show("Tarih seçilmedi!");
            }

            // Bu kısmı dialog referansı ile değiştirin
            if (this.pDialog) {
                var oDatePickerFragment = sap.ui.getCore().byId(this.pDialog.getId() + "--paymentDate");
                if (oDatePickerFragment) {
                    oDatePickerFragment.setDateValue(null); // DatePicker'ı temizle
                }
            }
        },

        onBankAccountRowPress: function (oEvent) {
            var oItem = oEvent.getSource();
            var oRadioButton = oItem.getCells()[0]; // İlk hücredeki RadioButton

            // RadioButton'u programatik olarak seç
            oRadioButton.setSelected(true);

            // Model güncellenmesini force et
            var selectedRowData = oItem.getBindingContext("mainModel").getObject();
            this.getView().getModel("mainModel").setProperty("/selectedBankAccount", selectedRowData);

            // Radio butonun seçim olayını manuel tetikle
            oRadioButton.fireSelect({ selected: true });
        },

        onPaymentTypeRowPress: function (oEvent) {
            var oItem = oEvent.getSource();
            var oRadioButton = oItem.getCells()[0]; // İlk hücredeki RadioButton

            // RadioButton'u programatik olarak seç
            oRadioButton.setSelected(true);

            // Model güncellenmesini force et
            var selectedRowDataPayment = oItem.getBindingContext("mainModel").getObject();
            this.getView().getModel("mainModel").setProperty("/selectedPaymentType", selectedRowDataPayment);

            // Radio butonun seçim olayını manuel tetikle
            oRadioButton.fireSelect({ selected: true });
        },

        // Function to handle the selection of a bank account
        onSelectBankAccount: function () {
            // Retrieve the currently selected bank account from the main model
            var selectedBankAccount = this.getView().getModel("mainModel").getProperty("/selectedBankAccount");
            this._oValueHelpDialog.close();
        },

        onselectedPaymentType: function () {
            var selectedPaymentType = this.getView().getModel("mainModel").getProperty("/selectedPaymentType");
            this._oValueHelpDialogPayment.close();
        },

        onSelectRadioButton: function (oEvent) {
            var selectedRowData = oEvent.getSource().getBindingContext("mainModel").getObject();
            this.getView().getModel("mainModel").setProperty("/selectedBankAccount", selectedRowData);

            // UI üzerindeki radio button'u manuel olarak işaretle
            oEvent.getSource().setSelected(true);
        },

        onSelectRadioButtonPayment: function (oEvent) {
            var selectedRowDataPayment = oEvent.getSource().getBindingContext("mainModel").getObject();
            this.getView().getModel("mainModel").setProperty("/selectedPaymentType", selectedRowDataPayment);

            // UI üzerindeki radio button'u manuel olarak işaretle
            oEvent.getSource().setSelected(true);
        },



        onSavePress: function () {
            var oMainModel = this.oMainModel;
            var selectedBankAccount = this.oMainModel.getProperty("/selectedBankAccount");
            var selectedPaymentType = this.oMainModel.getProperty("/selectedPaymentType");
            var selectedPaymentDate = this.oMainModel.getProperty("/selectedPaymentDate");


            if (!selectedBankAccount || !selectedBankAccount.BankAccountInternalID) {
                MessageBox.error("Lütfen banka hesap tanıtıcısı seçiniz!");
                return;
            }

            if (!selectedPaymentType || !selectedPaymentType.value_low) {
                MessageBox.error("Lütfen ödeme tipi seçiniz!");
                return;
            }

            if (!selectedPaymentDate) {
                MessageBox.error("Lütfen ödeme tarihi seçiniz!");
                return;
            }

            let aData = [];
            let aContexts = this.extensionAPI.getSelectedContexts();
            aContexts.forEach(element => {
                let data = element.getModel().getObject(element.getPath());
                aData.push(data);

            });
            this.oMainModel.setProperty("/SelectedItem", aData);



            var that = this
            var SelectedItems = this.oMainModel.getProperty("/SelectedItems");
            var selectedBankAccount = this.oMainModel.getProperty("/selectedBankAccount");
            var SelectedItems = this.oMainModel.getProperty("/SelectedItems");
            var selectedBankAccount = this.oMainModel.getProperty("/selectedBankAccount");

            if (SelectedItems && SelectedItems.length > 0) {
                // İlk öğenin Payercompany değerini referans alıyoruz
                var referencePayerCompany = SelectedItems[0].Payercompany;

                // Tüm öğelerin aynı Payercompany değerine sahip olup olmadığını kontrol ediyoruz
                var isAllSame = SelectedItems.every(function (item) {
                    return item.Payercompany === referencePayerCompany;
                });

                if (!isAllSame) {
                    // Hata mesajı gösteriliyor
                    MessageBox.error("Seçilen Ödeme Taleplerinin Ödeyen Firmaları Farklı Olamaz!");
                    return; // İşlem burada durduruluyor
                }

                // selectedBankAccount'taki CompanyCode ile seçili itemların Payercompany değerlerinin aynı olup olmadığını kontrol ediyoruz
                if (selectedBankAccount && selectedBankAccount.CompanyCode !== referencePayerCompany) {
                    MessageBox.error("Banka Hesabının Şirket Kodu ile Ödeme Taleplerinin Şirket Kodları Uyuşmuyor!");
                    return; // İşlem burada durduruluyor
                }

                let uniquePaymentGroups = [...new Set(SelectedItems.map(item => item.PaymentGroup))];

                // PaymentGroupAuth servisinden Appointmentstatus kontrolü
                var oModel = this.getView().getModel();
                var sCompanyCode = referencePayerCompany; // Ödeyen firma = şirket kodu

                // Asenkron OData okuma — devamını callback içine alıyoruz
                oModel.read("/BT_PAYMENTGROUP_AUTH", {
                    filters: [
                        new Filter("Companycode", FilterOperator.EQ, sCompanyCode)
                    ],
                    success: function (oData) {
                        var aResults = oData.results;

                        if (aResults.length === 0) {
                            // Servis kaydı yoksa güvenli tarafta kal, devam etme
                            MessageBox.error("Şirket koduna ait ödeme grubu yetki kaydı bulunamadı.");
                            return;
                        }

                        var sAppointmentstatus = aResults[0].Appointmentstatus;

                        if (sAppointmentstatus === "Tekli" && uniquePaymentGroups.length > 1) {
                            MessageBox.error("Farklı ödeme grupları tayin edilemez!");
                            return;
                        }

                        // Çoklu veya tek grup seçimi — devam et
                        that._continueConfirmAppoint(SelectedItems, selectedBankAccount);
                    },
                    error: function (oError) {
                        MessageBox.error("PaymentGroupAuth servisi okunurken hata oluştu.");
                    }
                });



                // Devam eden işlem buraya yazılır...
            } else {
                MessageBox.warning("Herhangi bir kalem seçilmedi.");
            }

        },

        _continueConfirmAppoint: function (SelectedItems, selectedBankAccount) {
            var that = this;
            var oMainModel = this.oMainModel;
            var selectedPaymentType = this.oMainModel.getProperty("/selectedPaymentType");
            var sSelectedDate = this.oMainModel.getProperty("/selectedPaymentDate");

            var selectedItems = this.oMainModel.getProperty("/SelectedItems");
            let hasError = false;


            selectedItems.forEach(function (item, index) {
                var paymentDateString = item.Paymentdate2; // Örneğin "18/12/2024"
                var selectedPaymentDateString = that.oMainModel.getProperty("/selectedPaymentDate"); // Örneğin "19/12/2024"

                // İlk tarihi '/' karakterlerinden temizle
                var sanitizedPaymentDateString = paymentDateString.replace(/\./g, ''); // "18122024"
                var sanitizedSelectedDateString = selectedPaymentDateString.replace(/\//g, ''); // "19122024"

                // Her iki tarihi de parçalara ayır
                var paymentYear = sanitizedPaymentDateString.substr(4, 4);  // "2024"
                var paymentMonth = sanitizedPaymentDateString.substr(2, 2); // "12" (0 tabanlı: 11)
                var paymentDate = sanitizedPaymentDateString.substr(0, 2);  // "18"

                var selectedYear = sanitizedSelectedDateString.substr(4, 4);  // "2024"
                var selectedMonth = sanitizedSelectedDateString.substr(2, 2); // "12" (0 tabanlı: 11)
                var selectedDay = sanitizedSelectedDateString.substr(0, 2);  // "19"

                // Date objeleri oluştur
                var paymentDateObj = (paymentYear + paymentMonth + paymentDate);
                var selectedDateObj = (selectedYear + selectedMonth + selectedDay);

                var selectedDateObj = parseInt(selectedDateObj, 10);
                var paymentDateObj = parseInt(paymentDateObj, 10);

                // Koşul: paymentDate, selectedDate'den küçük ya da eşit olamaz
                // if (selectedDateObj === paymentDateObj) {
                //     // Eğer tarihler eşitse işlemler sorunsuz devam eder
                //     console.log("Tarihler eşit, işlem devam ediyor.");
                // } else if (selectedDateObj > paymentDateObj) {
                //     // Eğer seçilen tarih büyükse işlemler devam eder
                //     console.log("Seçilen tarih, belirlenen tarihten büyük, işlem devam ediyor.");
                // } else {
                //     // Eğer seçilen tarih küçükse hata verilir
                //     MessageBox.error(
                //         "Seçilen ödeme tarihi, belirlenen ödeme tarihinden daha erken olamaz",
                //         {
                //             icon: MessageBox.Icon.ERROR,
                //             title: "Hata",
                //             actions: [MessageBox.Action.OK],
                //         }
                //     );
                //     hasError = true;  // Set error flag
                //     // return;  // Stop processing further
                // }
            });

            // If error occurred, stop further function execution
            if (hasError) {
                return;
            }

            let uniquePaymentTypes = [...new Set(SelectedItems.map(item => item.Paymenttype))];
            if (uniquePaymentTypes.length > 1) {
                MessageBox.error("Seçilen satırların ödeme tipleri tek bir değer içermelidir");
                return;
            }
            const selectedPaymentValueLow = selectedPaymentType.value_low; // Seçilen ödeme tipinin value_low kısmı
            if (uniquePaymentTypes[0] !== selectedPaymentValueLow) {
                MessageBox.error("Seçilen Ödeme tipi ile paket içerisindeki ödeme tipi uyuşmamaktadır");
                return;
            }

            // Housebank para birimi
            let houseBankCurrency = selectedBankAccount.BankAccountCurrency;

            // Seçilen para birimlerinin Housebank ile eşleşmesi kontrolü
            let currencies = SelectedItems.map(item => item.Currency);
            let invalidCurrencies = currencies.filter(currency => currency !== houseBankCurrency);

            if (invalidCurrencies.length > 0) {
                MessageBox.error("Seçilen para birimleri ile Ödeme paketi içerisinde ki para birimi uyuşmamaktadır");
                return;
            }
            var selectedPaymentDateString = that.oMainModel.getProperty("/selectedPaymentDate"); // Örneğin "19/12/2024"

            // İlk tarihi '/' karakterlerinden temizle
            var sanitizedSelectedDateString = selectedPaymentDateString.replace(/\//g, ''); // "19122024"

            // Tarihi parçalara ayır
            var selectedDay = sanitizedSelectedDateString.substr(0, 2);  // "19"
            var selectedMonth = sanitizedSelectedDateString.substr(2, 2); // "12"
            var selectedYear = sanitizedSelectedDateString.substr(4, 4);  // "2024"

            // Date objesi oluştur (string formatında)
            // var selectedDateString = selectedYear + selectedMonth + selectedDay; // "20241219"
            var selectedDateString = selectedDay + "." + selectedMonth + "." + selectedYear;



            const oHeader = {
                Bankaccountinternalid: selectedBankAccount.BankAccountInternalID,
                BankControlKey: selectedBankAccount.BankControlKey,
                Companycode: selectedBankAccount.CompanyCode,
                Housebank: selectedBankAccount.HouseBank,
                Housebankaccount: selectedBankAccount.HouseBankAccount,
                Paymentdatepb: sSelectedDate,
                IBAN: selectedBankAccount.IBAN,
                BankName: selectedBankAccount.BankName,
                Paymenttype: selectedPaymentValueLow,
                sSelectedDate: selectedDateString,
                BankInternalID: selectedBankAccount.BankInternalID

            };

            const aItems = SelectedItems.map((item) => {
                return {
                    Paymentline: item.Paymentline,
                    Paymentorder: item.Paymentorder,
                };
            });

            const oPayload = {
                ...oHeader,
                to_Line: aItems
            };

            var oModel = this.getView().getModel();

            oModel.create("/PYMBATCH_Bank", oPayload, {
                success: function (oData) {
                    oMainModel.setProperty("/BankValues", oData);

                    // Seçilen kalemlerin Paymentorder değerlerini logluyoruz
                    var aUniquePaymentOrders = [...new Set(SelectedItems.map(function (item) {
                        return item.Paymentorder;
                    }))];

                    aUniquePaymentOrders.forEach(function (sOrder) {
                        that._createUserLog(oModel, sOrder, "", "TAYIN_EDILDI");
                    });

                    sap.m.MessageBox.success("Tayin Etme işlemi başarılı.", {
                        onClose: function () {
                            that.ItemStatus();
                            that.updateAllSelectedIbans();
                            that._clearFiltersAndCloseDialog();
                        }.bind(that)
                    });
                },
                error: function (oError) {
                    var sErrorMsg = that._extractErrorMessage(oError, "Daha önce tayin edilen kalem seçtiniz veya işlem sırasında bir hata oluştu.");
                    MessageBox.error(sErrorMsg);
                }
            });


        },
        _clearFiltersAndCloseDialog: function () {
            // Önce filtreleri temizle
            this._clearAllFilters();

            // Sonra dialog'u kapat ve verileri temizle
            if (this.pDialog) {
                this.pDialog.close();
                this.pDialog.destroy();
                this.pDialog = null;
            }

            this.oMainModel.setProperty("/selectedBankAccount", {});
            this.oMainModel.setProperty("/SelectedItems", []);
            this.oMainModel.setProperty("/selectedPaymentType", []);
        },

        // Yeni fonksiyon: Tüm filtreleri temizle
        _clearAllFilters: function () {
            var oModel = this.getView().getModel("mainModel");

            // Orijinal veriyi geri yükle (eğer saklanmışsa)
            var aAllData = oModel.getProperty("/AllData");
            if (aAllData) {
                oModel.setProperty("/I_HouseBankAccountStdVH", aAllData);
            }

            // Filtre input alanlarını temizle - bu kodda Fragment içinden çıkarmak için farklı yaklaşım
            if (this._oValueHelpDialog) {
                this._clearValueHelpFilters();
            }

            // Eğer timeout varsa temizle
            if (this._filterTimeout) {
                clearTimeout(this._filterTimeout);
                this._filterTimeout = null;
            }
        },
        updateAllSelectedIbans: function () {
            var that = this;
            var oModel = this.getOwnerComponent().getModel();


            // İlk adım: PYMBATCH_Bank tablosundan tüm Paymentbatch ve IBAN değerlerini oku
            oModel.read("/PYMBATCH_Bank", {
                success: function (oBankData) {
                    if (!oBankData.results || oBankData.results.length === 0) {

                        MessageBox.warning("PYMBATCH_Bank tablosunda kayıt bulunamadı.");
                        return;
                    }

                    // Paymentbatch-IBAN eşleştirmelerini tut
                    var aPaymentbatchIbanMap = [];
                    oBankData.results.forEach(function (oBank) {
                        if (oBank.Paymentbatch && oBank.IBAN) {
                            aPaymentbatchIbanMap.push({
                                Paymentbatch: oBank.Paymentbatch,
                                IBAN: oBank.IBAN
                            });
                        }
                    });

                    console.log("Paymentbatch-IBAN eşleştirmeleri:", aPaymentbatchIbanMap);

                    if (aPaymentbatchIbanMap.length === 0) {

                        MessageBox.warning("PYMBATCH_Bank tablosunda geçerli Paymentbatch-IBAN eşleştirmesi bulunamadı.");
                        return;
                    }

                    // İkinci adım: PYMBATCH_Line tablosundan Paymentbatch, Paymentorder, Paymentline eşleştirmelerini oku
                    oModel.read("/PYMBATCH_Line", {
                        success: function (oLineData) {
                            if (!oLineData.results || oLineData.results.length === 0) {

                                MessageBox.warning("PYMBATCH_Line tablosunda kayıt bulunamadı.");
                                return;
                            }

                            // Paymentbatch -> [Paymentorder, Paymentline] eşleştirmelerini tut
                            var aPaymentbatchOrderLineMap = [];
                            oLineData.results.forEach(function (oLine) {
                                if (oLine.Paymentbatch && oLine.Paymentorder && oLine.Paymentline) {
                                    aPaymentbatchOrderLineMap.push({
                                        Paymentbatch: oLine.Paymentbatch,
                                        Paymentorder: oLine.Paymentorder,
                                        Paymentline: oLine.Paymentline
                                    });
                                }
                            });

                            console.log("Paymentbatch-OrderLine eşleştirmeleri:", aPaymentbatchOrderLineMap);

                            if (aPaymentbatchOrderLineMap.length === 0) {

                                MessageBox.warning("PYMBATCH_Line tablosunda geçerli eşleştirme bulunamadı.");
                                return;
                            }


                            // Üçüncü adım: Final eşleştirme listesi oluştur (Paymentorder, Paymentline, IBAN)
                            var aFinalMapping = [];
                            aPaymentbatchOrderLineMap.forEach(function (oOrderLine) {
                                // Bu Paymentbatch için IBAN bul
                                var oMatchingBank = aPaymentbatchIbanMap.find(function (oBank) {
                                    return oBank.Paymentbatch === oOrderLine.Paymentbatch;
                                });

                                if (oMatchingBank && oOrderLine.Paymentorder && oOrderLine.Paymentline) {
                                    aFinalMapping.push({
                                        Paymentorder: String(oOrderLine.Paymentorder),  // String olarak bırak
                                        Paymentline: oOrderLine.Paymentline,           // Sayısal değer olarak bırak
                                        SelectedIban: oMatchingBank.IBAN
                                    });
                                }
                            });

                            console.log("Final eşleştirme listesi:", aFinalMapping);

                            if (aFinalMapping.length === 0) {

                                MessageBox.warning("Güncellenecek IBAN eşleştirmesi bulunamadı.");
                                return;
                            }

                            // Onay kutusu göstermeden direkt olarak güncelleme işlemine devam et
                            that.executeIbanUpdates(aFinalMapping);


                        },
                        error: function (oError) {

                            console.error("PYMBATCH_Line tablosundan veri alınırken hata:", oError);
                            MessageBox.error("PYMBATCH_Line tablosundan veri alınırken bir hata oluştu.");
                        }
                    });
                },
                error: function (oError) {

                    console.error("PYMBATCH_Bank tablosundan veri alınırken hata:", oError);
                    MessageBox.error("PYMBATCH_Bank tablosundan veri alınırken bir hata oluştu.");
                }
            });
        },
        executeIbanUpdates: function (aUpdates) {
            var that = this;
            var oModel = this.getOwnerComponent().getModel();

            // Batch işlemi için hazırlık
            oModel.setUseBatch(true);

            // Busy indicator başlat


            // Başarılı ve başarısız işlem sayaçları
            var iSuccessCount = 0;
            var iErrorCount = 0;
            var aFailedItems = [];

            // Tüm işlemleri izlemek için Promise dizisi
            var aPromises = [];

            // Her güncelleme için işlem yap
            aUpdates.forEach(function (oUpdate) {
                var oPromise = new Promise(function (resolve, reject) {
                    // Key alanlarını kontrol et
                    if (!oUpdate.Paymentorder || oUpdate.Paymentline === undefined || oUpdate.Paymentline === null) {
                        console.error("Eksik key alanları:", oUpdate);
                        iErrorCount++;
                        aFailedItems.push({
                            item: oUpdate,
                            error: "Paymentorder veya Paymentline eksik"
                        });
                        resolve();
                        return;
                    }

                    // Item path
                    var sItemPath = "/Items(Paymentorder='" + oUpdate.Paymentorder + "',Paymentline=" + oUpdate.Paymentline + ")";

                    // Önce kaydı oku ve ETag'i al
                    oModel.read(sItemPath, {
                        success: function (oData, oResponse) {
                            // ETag'i response header'dan al
                            var sETag = oResponse.headers["etag"] || "*";

                            // Güncelleme verisi
                            var oUpdateData = {
                                SelectedIban: oUpdate.SelectedIban,
                                Paymentorder: oUpdate.Paymentorder,
                                Paymentline: oUpdate.Paymentline

                            };

                            // ETag ile güncelleme yap
                            oModel.update(sItemPath, oUpdateData, {
                                headers: {
                                    "If-Match": sETag
                                },
                                success: function () {
                                    iSuccessCount++;
                                    resolve();
                                },
                                error: function (oError) {
                                    console.error("Kayıt güncellenirken hata:", oError, "Path:", sItemPath, "ETag:", sETag);
                                    iErrorCount++;
                                    aFailedItems.push({
                                        item: oUpdate,
                                        path: sItemPath,
                                        error: "Kayıt güncellenirken hata oluştu: " + (oError.message || oError.statusText || "Bilinmeyen hata")
                                    });
                                    resolve(); // Hata olsa da Promise'i çözümlüyoruz ki tüm işlemleri bekleyebilelim
                                }
                            });
                        },
                        error: function (oError) {
                            console.error("Kayıt okunurken hata:", oError, "Path:", sItemPath);
                            iErrorCount++;
                            aFailedItems.push({
                                item: oUpdate,
                                path: sItemPath,
                                error: "Kayıt okunurken hata oluştu: " + (oError.message || oError.statusText || "Bilinmeyen hata")
                            });
                            resolve(); // Hata olsa da Promise'i çözümlüyoruz
                        }
                    });
                });

                aPromises.push(oPromise);
            });

            // Tüm işlemler tamamlandığında
            Promise.all(aPromises).then(function () {
                // Busy indicator'ı kapat


            }).catch(function (oError) {
                BusyIndicator.hide();
                console.error("Güncelleme işlemi sırasında beklenmeyen hata:", oError);
                MessageBox.error("Güncelleme işlemi sırasında beklenmeyen bir hata oluştu.");
            });
        },
        ItemStatus: function () {
            var oMainModel = this.oMainModel;
            var aSelectedItems = oMainModel.getProperty("/SelectedItem"); // Veriyi modelden doğru aldığından emin ol
            var oModel = this.getView().getModel();
            var that = this;

            // 1. Payercompany bazlı grupla
            var oGroupedItems = {};
            aSelectedItems.forEach(function (item) {
                var sPayerCompany = item.Payercompany;
                if (!oGroupedItems[sPayerCompany]) {
                    oGroupedItems[sPayerCompany] = [];
                }
                oGroupedItems[sPayerCompany].push(item);
            });
            oMainModel.setProperty("/oGroupedItems", oGroupedItems);

            // Benzersiz paymentorder’ları al
            var aUniqueOrders = [...new Set(aSelectedItems.map(item => item.Paymentorder))];

            // 2. Header entity’sinden veri oku
            var oGroupedResults = {};
            var aReadPromises = aUniqueOrders.map(function (sPaymentorder) {
                return new Promise(function (resolve, reject) {
                    var sKeyPath = oModel.createKey("/Header", { Paymentorder: sPaymentorder });

                    oModel.read(sKeyPath, {
                        success: function (oData) {
                            var aItems = Array.isArray(oData.results) ? oData.results : [oData];
                            oGroupedResults[sPaymentorder] = aItems;
                            resolve();
                        },
                        error: function () {
                            // Hata olsa bile resolve ediyoruz ki Promise.all patlamasın, logluyoruz.
                            console.error("Paymentorder " + sPaymentorder + " için Header verisi alınamadı.");
                            resolve();
                        }
                    });
                });
            });

            // 3. Header'dan sonra Items entity'sinden kalem sayısını al
            var aItemCountPromises = aUniqueOrders.map(function (sPaymentorder) {
                return new Promise(function (resolve, reject) {
                    oModel.read("/Items", {
                        filters: [new sap.ui.model.Filter("Paymentorder", sap.ui.model.FilterOperator.EQ, sPaymentorder)],
                        success: function (oData) {
                            var iItemCount = oData.results.length;
                            if (!oMainModel.getProperty("/ItemCounts")) {
                                oMainModel.setProperty("/ItemCounts", {});
                            }
                            var oItemCounts = oMainModel.getProperty("/ItemCounts");
                            oItemCounts[sPaymentorder] = iItemCount;
                            oMainModel.setProperty("/ItemCounts", oItemCounts);
                            resolve();
                        },
                        error: function () {
                            console.error("Paymentorder " + sPaymentorder + " için kalem sayısı alınamadı.");
                            resolve();
                        }
                    });
                });
            });

            // 4. Özet bilgileri hesapla
            var oSummaryPerCompany = {};
            Object.entries(oGroupedItems).forEach(([sCompanyCode, aItems]) => {
                var fTotalAmount = aItems.reduce((sum, item) => sum + parseFloat(item.Amount || "0"), 0);
                oSummaryPerCompany[sCompanyCode] = {
                    itemCount: aItems.length,
                    totalAmount: fTotalAmount
                };
            });
            oMainModel.setProperty("/oSummaryPerCompany", oSummaryPerCompany);

            // 5. Status güncelle
            var aUpdatePromises = aSelectedItems.map(function (oItem) {
                return new Promise(function (resolve, reject) {
                    var sKeyPath = oModel.createKey("/Items", {
                        Paymentorder: oItem.Paymentorder,
                        Paymentline: oItem.Paymentline
                    });

                    // Önce ETag almak için okuyoruz (Concurrency control)
                    oModel.read(sKeyPath, {
                        success: function (oData, oResponse) {
                            // DİKKAT: Buradaki that.TotalValues(aSelectedItems); SİLİNDİ.

                            var sETag = oResponse.headers["etag"];
                            var oPayload = {
                                Paymentorder: oItem.Paymentorder,
                                Paymentline: oItem.Paymentline,
                                Status: "40"
                            };

                            oModel.update(sKeyPath, oPayload, {
                                headers: {
                                    "If-Match": sETag
                                },
                                success: function () {
                                    resolve(); // Sadece resolve ediyoruz.
                                },
                                error: function () {
                                    // Bireysel hatalar tüm akışı durdurmasın
                                    console.error("Status güncellemesi hatası: " + oItem.Paymentorder);
                                    resolve();
                                }
                            });
                        },
                        error: function () {
                            console.error("ETag okuma hatası: " + oItem.Paymentorder);
                            resolve();
                        }
                    });
                });
            });

            // 6. Tüm işlemler bittiğinde
            Promise.all([...aReadPromises, ...aItemCountPromises, ...aUpdatePromises])
                .then(function () {
                    // DİKKAT: TotalValues BURADA çağrılmalı.
                    // Böylece tüm kalemlerin statüsü '40' olduktan sonra Header tablosuna tek bir update atılır.
                    that.TotalValues(aSelectedItems);

                    console.log("Gruplanmış Veriler:", oGroupedResults);
                    console.log("Kalem Sayıları:", oMainModel.getProperty("/ItemCounts"));
                })
                .catch(function (err) {
                    console.error(err);
                    MessageBox.error("İşlemler sırasında beklenmedik bir hata oluştu.");
                });
        },
        TotalValues: function (aSelectedItems) {
            var oMainModel = this.oMainModel;
            // var aSelectedItems = oMainModel.getProperty("/SelectedItems");
            var BankValues = oMainModel.getProperty("/BankValues");
            var sPaymentbatch = BankValues.Paymentbatch;
            var oModel = this.getView().getModel();

            var totalitem = aSelectedItems.length;
            var formattedTotalItem = totalitem.toString()

            var totalAmount = 0;

            // Toplamı hesapla (string veriyi float'a dönüştür ve topla)
            aSelectedItems.forEach(function (oItem) {
                if (oItem.Amount) {
                    // Amount değerini virgül yerine nokta kullanarak sayıya çevir
                    var itemAmount = parseFloat(oItem.Amount.replace(",", "."));
                    totalAmount += itemAmount;
                }
            });
            var formattedTotalAmount = totalAmount.toLocaleString("de-DE", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            });


            var sKeyPath = oModel.createKey("/PYMBATCH_Bank", {
                Paymentbatch: sPaymentbatch,
            });

            oModel.read(sKeyPath, {
                success: function (oData, oResponse) {
                    // var sETag = oResponse.headers["etag"];

                    var oPayload = {
                        Paymentbatch: BankValues.Paymentbatch,
                        TotalItem: formattedTotalItem,
                        TotalAmount: formattedTotalAmount
                    };

                    oModel.update(sKeyPath, oPayload, {
                        // headers: {
                        //     "If-Match": sETag
                        // },
                        success: function () {
                        },
                        error: function () {
                            MessageBox.error("Status güncellemesi sırasında bir hata oluştu.");
                        }
                    });
                },
                error: function () {
                    MessageBox.error("ETag alınırken bir hata oluştu.");
                }
            });

        },
        _closeAndClearDialog: function () {
            if (this.pDialog) {
                this.pDialog.close();
                this.pDialog.destroy(); // Bu satırı ekleyin
                this.pDialog = null;     // Bu satırı ekleyin
            }

            this.oMainModel.setProperty("/selectedBankAccount", {});
            this.oMainModel.setProperty("/SelectedItems", []);
            this.oMainModel.setProperty("/selectedPaymentType", []);
        },



        onCloseValueHelpDialog: function () {
            this._oValueHelpDialog.close();
        },

        onCloseDialog: function () {
            this.pDialog.close();
        },

        onTabSelect: function (oEvent) {
            var sSelectedKey = oEvent.getParameter("selectedKey");
            var oModel = this.getModel("viewModel");

            if (sSelectedKey === "tab0") {
                oModel.setProperty("/assignButtonEnabled", false); // Birinci sekme için inaktif
            } else {
                oModel.setProperty("/assignButtonEnabled", true); // Diğer sekmeler için aktif
            }
        },
        onTopluEtkinlestir: function (oEvent) {
            var oExtensionAPI = this.extensionAPI;
            var aContexts = oExtensionAPI.getSelectedContexts();
            var oModel = this.getView().getModel();

            if (!aContexts || aContexts.length === 0) {
                MessageToast.show("Lütfen etkinleştirmek istediğiniz kaydı seçin.");
                return;
            }

            var sUsername = "";
            if (sap.ushell && sap.ushell.Container) {
                sUsername = sap.ushell.Container.getUser().getFullName();
            }

            var sAuthPath = oModel.createKey("/Button", {
                Username: sUsername  // Buradaki "Username" kısmını gerçek key property adıyla değiştirin
            });

            oExtensionAPI.securedExecution(function () {
                return new Promise(function (resolve, reject) {

                    oModel.read(sAuthPath, {
                        success: function (oData) {
                            var sTopluEtkinlestirStatus = oData.OPYTopluEtkinlestir ? oData.OPYTopluEtkinlestir.toUpperCase() : "";

                            if (sTopluEtkinlestirStatus.includes("VAR")) {

                                oExtensionAPI.invokeActions("active", aContexts)
                                    .then(function () {

                                        aContexts.forEach(function (oContext) {
                                            var sPaymentbatch = oContext.getProperty("Paymentbatch");
                                            that._createUserLog(oModel, sPaymentbatch, sUsername, "TOPLU_ETKINLESTIRILDI");
                                        });

                                        oExtensionAPI.refreshTable();
                                        resolve();
                                    })
                                    .catch(function (oError) {
                                        MessageBox.error("İşlem sırasında bir backend hatası oluştu. Lütfen tekrar deneyiniz.");
                                        reject(oError);
                                    });

                            } else {
                                MessageBox.error("Bu işlemi gerçekleştirmek için 'Toplu Etkinleştir' yetkiniz bulunmamaktadır.");
                                reject();
                            }
                        },
                        error: function (oError) {
                            var sErrorMsg = "Yetki kontrolü yapılamadı. Kullanıcı yetki matrisinde tanımlı olmayabilir.";

                            try {
                                var oParsedError = JSON.parse(oError.responseText);
                                sErrorMsg = oParsedError.error.message.value || sErrorMsg;
                            } catch (e) {
                                // JSON parse edilemezse default hata mesajında kal
                            }

                            MessageBox.error(sErrorMsg);
                            reject(oError);
                        }
                    });
                });
            });
        },
        onDeleteButton: function () {

            var oModel = this.getView().getModel();
            var aContexts = this.extensionAPI.getSelectedContexts();
            var that = this;

            if (!aContexts.length) {
                MessageBox.warning("Lütfen silmek için en az bir öğe seçin.");
                return;
            }

            // Fiori Launchpad üzerinden aktif kullanıcıyı alıyoruz
            var sUsername = "";
            if (sap.ushell && sap.ushell.Container) {
                sUsername = sap.ushell.Container.getUser().getFullName();
            }

            var sAuthPath = oModel.createKey("/Button", {
                Username: sUsername  // Buradaki "Username" kısmını gerçek key property adıyla değiştirin
            });

            // Yetki Tablosundan Kullanıcıyı Oku
            oModel.read(sAuthPath, {
                success: function (oData) {
                    var sTalimatSilStatus = oData.OPYTalimatSil ? oData.OPYTalimatSil.toUpperCase() : "";

                    if (!sTalimatSilStatus.includes("VAR")) {
                        MessageBox.error("Bu işlemi gerçekleştirmek için 'Sil' yetkiniz bulunmamaktadır.");
                        return;
                    }

                    // Kullanıcı yetkiliyse silme işlemine devam et
                    // Önce `Item` tablosundaki `Status` alanını güncelle
                    var aBatches = aContexts.map(oContext => oContext.getObject().Paymentbatch);

                    that.updateItemStatus(aBatches)
                        .then(() => {
                            console.log("Status güncellemeleri tamamlandı, şimdi silme işlemi başlatılıyor.");
                            return that.deleteBatchData(aBatches); // Silme işlemi başlat
                        })
                        .then(() => {
                            aBatches.forEach(function (sBatch) {
                                that._createUserLog(oModel, sBatch, sUsername, "SILINDI");
                            });
                            MessageBox.success("Seçilen kalemler başarıyla güncellendi ve silindi.");
                        })
                        .catch(error => {
                            console.error("Hata oluştu:", error);
                            // MessageBox.error("İşlem sırasında bir hata oluştu.");
                        });
                },
                error: function (oError) {
                    var sErrorMsg = "Yetki kontrolü yapılamadı. Kullanıcı yetki matrisinde tanımlı olmayabilir.";

                    try {
                        var oParsedError = JSON.parse(oError.responseText);
                        sErrorMsg = oParsedError.error.message.value || sErrorMsg;
                    } catch (e) {
                        // JSON parse edilemezse default hata mesajında kal
                    }

                    MessageBox.error(sErrorMsg);
                }
            });
        },
        updateItemStatus: function (paymentBatches) {
            var oModel = this.getView().getModel();
            var that = this;

            var aReadPromises = paymentBatches.map(function (paymentBatch) {
                return new Promise(function (resolve, reject) {
                    oModel.read("/PYMBATCH_Line", {
                        filters: [new sap.ui.model.Filter("Paymentbatch", sap.ui.model.FilterOperator.EQ, paymentBatch)],
                        success: function (oData) {
                            if (!oData.results || oData.results.length === 0) {
                                console.warn("Güncellenecek `PYMBATCH_Line` kaydı bulunamadı.");
                                resolve([]);
                                return;
                            }

                            var paymentOrders = oData.results.map(item => ({
                                Paymentorder: item.Paymentorder,
                                Paymentline: item.Paymentline
                            }));

                            resolve(paymentOrders);
                        },
                        error: function (oError) {
                            console.error("Hata oluştu:", oError);
                            reject(oError);
                        }
                    });
                });
            });

            return Promise.all(aReadPromises)
                .then(function (allPaymentOrders) {
                    var flatList = [].concat(...allPaymentOrders);

                    if (flatList.length === 0) {
                        console.warn("Hiçbir güncellenecek kayıt bulunamadı, işlem iptal ediliyor.");
                        return Promise.resolve(); // Eğer güncellenecek bir şey yoksa boş bir Promise döndür
                    }

                    let updatePromises = flatList.map(function (order) {
                        return new Promise(function (resolve, reject) {
                            var sKeyPath = oModel.createKey("/Items", {
                                Paymentorder: order.Paymentorder,
                                Paymentline: order.Paymentline
                            });

                            oModel.read(sKeyPath, {
                                success: function (oData, oResponse) {
                                    var sETag = oResponse.headers["etag"];

                                    var oPayload = {
                                        Paymentorder: order.Paymentorder,
                                        Paymentline: order.Paymentline,
                                        Status: "30",
                                        SelectedIban: ""
                                    };

                                    oModel.update(sKeyPath, oPayload, {
                                        headers: {
                                            "If-Match": sETag
                                        },
                                        success: function () {
                                            console.log("Status başarıyla güncellendi: ", order.Paymentorder);
                                            resolve();
                                        },
                                        error: function (oError) {
                                            console.error("Status güncelleme hatası:", oError);
                                            MessageBox.error("Status güncellemesi sırasında bir hata oluştu.");
                                            reject(oError);
                                        }
                                    });
                                },
                                error: function () {
                                    console.error("ETag alınırken hata oluştu.");
                                    MessageBox.error("ETag alınırken bir hata oluştu.");
                                    reject();
                                }
                            });
                        });
                    });

                    return Promise.all(updatePromises);
                });
        },
        deleteBatchData: function (paymentBatches) {
            var that = this;
            this.updateBankTable(paymentBatches)
                .then(() => {
                    console.log("PYMBATCH_Bank güncellemesi tamamlandı, şimdi PYMBATCH_Line güncellenecek.");
                    return that.updateLineTable(paymentBatches);
                })
                .then(() => {
                    console.log("PYMBATCH_Line güncellemesi de tamamlandı.");
                    MessageBox.success("Seçilen veriler başarıyla güncellendi.");
                })
                .catch(error => {
                    console.error("Hata oluştu:", error);
                    // MessageBox.error("İşlem sırasında bir hata oluştu.");
                });
        },

        updateBankTable: function (paymentBatches) {
            var oModel = this.getView().getModel();

            var oModel = this.getView().getModel(); // OData Model'ini al
            var sPath = "/PYMBATCH_Bank('" + paymentBatches + "')"; // OData'daki ilgili kayıt yolu

            // Kullanıcıdan onay almak için bir MessageBox aç
            sap.m.MessageBox.confirm("Bu kaydı silmek istediğinizden emin misiniz?", {
                actions: [sap.m.MessageBox.Action.YES, sap.m.MessageBox.Action.NO],
                onClose: function (oAction) {
                    if (oAction === sap.m.MessageBox.Action.YES) {
                        oModel.remove(sPath, {
                            success: function () {
                                sap.m.MessageToast.show("Kayıt başarıyla silindi.");
                                var sUser = "";
                                if (sap.ushell && sap.ushell.Container && sap.ushell.Container.getUser) {
                                    sUser = sap.ushell.Container.getUser().getFullName() || sap.ushell.Container.getUser().getId();
                                }
                                that._createUserLog(oModel, paymentBatches, sUser, "SILINDI");
                            },
                            error: function (oError) {
                                sap.m.MessageBox.error("Silme işlemi sırasında hata oluştu!");
                            }
                        });
                    }
                }
            });
        },
        onFilterChange: function (oEvent) {
            // Küçük bir gecikme ekleyerek çok sık filtreleme yapmayı önle
            if (this._filterTimeout) {
                clearTimeout(this._filterTimeout);
            }

            var that = this;
            this._filterTimeout = setTimeout(function () {
                that.onApplyFilters();
            }, 300); // 300ms gecikme
        },
        onValueHelpPaymentGroup: function (oEvent) {
            var oView = this.getView();
            var oInput = oEvent.getSource();

            if (!this._pPaymentGroupDialog) {
                this._pPaymentGroupDialog = Fragment.load({
                    id: oView.getId(),
                    name: "com/erenho/project/ext/fragment/PaymentGroupValueHelp",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                }.bind(this)).catch(function (oError) {
                    MessageBox.error("Dialog bileşeni yüklenirken sistemsel bir hata oluştu.", {
                        title: "Hata",
                        details: oError.message || oError
                    });
                }.bind(this));
            }

            this._pPaymentGroupDialog.then(function (oDialog) {
                var oBinding = oDialog.getBinding("items");
                if (oBinding) {
                    oBinding.filter([]);
                }
                oDialog.open();
            });
        },
        _createUserLog: function (oModel, sPaymentOrderOrBatch, sUsername, sLogAction) {
            var finalPaymentOrder = (sPaymentOrderOrBatch && sPaymentOrderOrBatch !== "") ? String(sPaymentOrderOrBatch) : "99999";

            if (!sUsername && sap.ushell && sap.ushell.Container && sap.ushell.Container.getUser) {
                var oUserInfo = sap.ushell.Container.getUser();
                sUsername = oUserInfo.getFullName() || oUserInfo.getId();
            }

            var logPayload = {
                Paymentorder: finalPaymentOrder,
                Username: sUsername || "",
                LogAction: sLogAction
            };

            oModel.create("/UserLog", logPayload, {
                success: function () {
                    console.log("Log iletildi. Order/Batch: " + finalPaymentOrder + " | Aksiyon: " + sLogAction + " | Kullanıcı: " + sUsername);
                },
                error: function (err) {
                    console.error("Log oluşturulamadı:", err);
                }
            });
        },

        onValueHelpSearchPaymentGroup: function (oEvent) {
            var sValue = oEvent.getParameter("value");
            var oFilter = new Filter({
                filters: [
                    new Filter("Paymentgroup", FilterOperator.Contains, sValue),
                    new Filter("Companycode", FilterOperator.Contains, sValue)
                ],
                and: false
            });

            var oBinding = oEvent.getSource().getBinding("items");

            try {
                oBinding.filter([oFilter]);
            } catch (oError) {
                MessageBox.error("Filtreleme sırasında bir hata oluştu. Lütfen tekrar deneyin.");
            }
        },

        /**
         * @description Arama yardımından bir değer seçildiğinde Input alanına aktarır.
         * Developer: Oğuzhan Kenar
         * Date: 2026-02-23
         * @param {sap.ui.base.Event} oEvent
         */
        onValueHelpConfirmPaymentGroup: function (oEvent) {
            var oSelectedItem = oEvent.getParameter("selectedItem");
            var oInput = this.byId("paymentGroupInput");

            if (oSelectedItem) {
                // Şirket kodu değil, sadece Ödeme Grubu (Title) değerini alıyoruz
                var sTitle = oSelectedItem.getTitle();

                oInput.setValue(sTitle);

                // DÜZELTME: SmartFilterBar'ın filtreyi algılaması için change eventini tetikliyoruz
                oInput.fireChange({ value: sTitle });

                sap.m.MessageToast.show("Seçim başarıyla uygulandı.");
            }

            var oBinding = oEvent.getSource().getBinding("items");
            if (oBinding) {
                oBinding.filter([]);
            }
        },

        /**
         * @description Arama yardımı iptal edildiğinde filtreyi temizler.
         * Developer: Oğuzhan Kenar
         * Date: 2026-02-23
         * @param {sap.ui.base.Event} oEvent
         */
        onValueHelpClosePaymentGroup: function (oEvent) {
            var oBinding = oEvent.getSource().getBinding("items");
            if (oBinding) {
                oBinding.filter([]);
            }
        },

        _extractErrorMessage: function (oError, sDefaultMsg) {
            var sMsg = sDefaultMsg || "İşlem sırasında bir hata oluştu.";
            if (!oError) {
                return sMsg;
            }
            try {
                if (oError.responseText) {
                    var oParsed = JSON.parse(oError.responseText);
                    if (oParsed.error) {
                        if (oParsed.error.message && oParsed.error.message.value) {
                            sMsg = oParsed.error.message.value;
                        } else if (typeof oParsed.error.message === "string") {
                            sMsg = oParsed.error.message;
                        }
                        if (oParsed.error.innererror && oParsed.error.innererror.errordetails && oParsed.error.innererror.errordetails.length > 0) {
                            var aDetails = oParsed.error.innererror.errordetails
                                .filter(function (d) { return d.message && d.message !== sMsg; })
                                .map(function (d) { return d.message; });
                            if (aDetails.length > 0) {
                                sMsg += "\n" + aDetails.join("\n");
                            }
                        }
                    }
                } else if (oError.message) {
                    sMsg = oError.message;
                }
            } catch (e) {
                if (typeof oError.responseText === "string" && oError.responseText.indexOf("<message") !== -1) {
                    var match = oError.responseText.match(/<message[^>]*>([\s\S]*?)<\/message>/i);
                    if (match && match[1]) {
                        sMsg = match[1];
                    }
                } else if (oError.message) {
                    sMsg = oError.message;
                }
            }
            return sMsg;
        }

    };
});