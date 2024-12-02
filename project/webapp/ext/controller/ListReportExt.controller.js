sap.ui.define([
    "sap/m/MessageToast",
    "sap/m/Dialog",
    "sap/m/Text",
    "sap/m/Button",
    "sap/m/ComboBox",
    "sap/m/Label",
    "sap/ui/core/Item",
    "sap/m/MessageBox"
], function (MessageToast, Dialog, Text, Button, ComboBox, Label, Item, MessageBox) {
    'use strict';
    return {

        onInit: function () {

            var oDataModel = this.getOwnerComponent().getModel("oDataModel");
            this.oMainModel = this.getOwnerComponent().getModel("mainModel");
            this.getView().setModel(this.oMainModel, "mainModel");

        },
        onAddItem: function (oEvent) {

            var oComboBox = new ComboBox({
                placeholder: "Bir seçenek seçin..."
            });

            var oLabel = new Label({
                text: "Bir seçenek seçiniz",
                labelFor: oComboBox
            });

            var oDialog = new Dialog({
                title: "Popup Başlık",
                content: [
                    oLabel,
                    oComboBox
                ],
                beginButton: new Button({
                    text: "Tamam",
                    press: function () {

                        var selectedItem = oComboBox.getSelectedItem();
                        if (selectedItem) {
                            var selectedKey = selectedItem.getKey();
                            var selectedText = selectedItem.getText();

                            this.oMainModel.setProperty("/selectedKey", selectedKey);

                            MessageToast.show("Seçilen öğe: " + selectedText + " (Key: " + selectedKey + ")");
                            this.onProcessSelectedValue(selectedKey, selectedText);
                        } else {
                            MessageToast.show("Bir öğe seçilmedi.");
                        }
                        oDialog.close();
                    }.bind(this) 
                }),
                afterClose: function () {
                    oDialog.destroy();
                }
            });

            var oModel = this.getView().getModel();
            this.onGetHeader(oModel, oComboBox, oDialog);

            oDialog.open();
        },

        onGetHeader: function (oModel, oComboBox, oDialog) {
            oModel.read("/PYMBATCH_Bank", {
                success: function (oData) {
                    oComboBox.removeAllItems();
                    oData.results.forEach(function (item) {
                        oComboBox.addItem(new Item({
                            key: item.Paymentbatch,
                            text: item.Paymentbatch
                        }));
                    });
                },
                error: function (oError) {
                    console.error("Veri alma hatası:", oError);
                    MessageBox.error("Veri alırken bir hata oluştu.");
                }
            });
        },

        onProcessSelectedValue: function (key, text) {
            let aData = [];
            let aContexts = this.extensionAPI.getSelectedContexts();
            aContexts.forEach(element => {
                let data = element.getModel().getObject(element.getPath());
                aData.push(data); 

            });
            let oPayload = {
                Paymentbatch: key,
                to_Line: aData.map(row => ({
                    Paymentorder: row.Paymentorder,
                    Paymentline: row.Paymentline
                }))
            };

            this._postDataToService(oPayload);
        },
        _postDataToService: function (oPayload) {

            var oModel = this.getView().getModel(); 

            oModel.create("/PYMBATCH_Bank", oPayload, {
                success: function (oData) {
                    MessageBox.success("Tayin Etme işlemi başarılı.");
            
                 
            
                    oModel.read("/PYMBATCH_Bank", {
                        success: function (oData) {
                            var EndRow = oData.results[oData.results.length - 1];
                            var Paymentbatch = EndRow.Paymentbatch;
            
                            var sPath = "/PYMBATCH_Bank(Paymentbatch='" + Paymentbatch + "')";
                
                            oModel.remove(sPath, {
                                success: function () {
                                    MessageBox.success("Tayin Etme işlemi başarılı.");
                                },
                                error: function (oError) {
                                    MessageBox.error("Tayin Etme işlemi başarısız.");
                                }
                            });

                        },
                        error: function (oError) {
                            MessageBox.error("Tayin Etme işlemi başarısız.");
                        }
                    });
                },
                error: function (oError) {
                    MessageBox.error("Tayin Etme işlemi başarısız.");
                }
            });
            
        },
        openButton: function(oEvent) {
        MessageToast.show("Custom handler invoked.");
        },
        onDeleteLine: function(oEvent) {
        MessageToast.show("Custom handler invoked.");
        }
    };
});
